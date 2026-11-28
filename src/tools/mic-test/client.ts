import { announce } from '~/lib/client/announce';
import { LevelMonitor, levelPercent, micErrorKind, peakDb, pickMimeType, rmsDb, type Verdict } from './logic';

type State = 'idle' | 'requesting' | 'live' | 'error' | 'unsupported';

const RECORD_SECONDS = 5;
const DEVICE_KEY = 'mic-test-device';

export function initMicTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const startBtn = $<HTMLButtonElement>('[data-mic-start]');
  const startLabel = $('[data-mic-start-label]');
  const stopBtn = $<HTMLButtonElement>('[data-mic-stop]');
  const deviceField = $('[data-mic-device-field]');
  const deviceSelect = $<HTMLSelectElement>('[data-mic-device]');
  const message = $('[data-mic-message]');
  const meter = $('[data-mic-meter]');
  const fill = $('[data-mic-fill]');
  const peakMark = $('[data-mic-peak]');
  const canvas = $<HTMLCanvasElement>('[data-mic-wave]');
  const recordBlock = $('[data-mic-record-block]');
  const recordBtn = $<HTMLButtonElement>('[data-mic-record]');
  const recordLabel = $('[data-mic-record-label]');
  const audio = $<HTMLAudioElement>('[data-mic-audio]');
  const info = $('[data-mic-info]');
  const noiseBox = $<HTMLInputElement>('[data-mic-noise]');

  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let frame = 0;
  let recorder: MediaRecorder | null = null;
  let recordingUrl: string | null = null;
  let lastAria = 0;
  let verdict: Verdict = 'waiting';
  /** Numéro du dernier démarrage : un démarrage plus ancien qui aboutit en retard est abandonné. */
  let startId = 0;
  let waveColor = '#2a47d4';
  const monitor = new LevelMonitor();

  const setState = (state: State) => {
    // Le bouton qui a le focus peut disparaître (Démarrer ↔ Arrêter) : le focus suit le bouton visible.
    const hadFocus = root.contains(document.activeElement) && (document.activeElement === startBtn || document.activeElement === stopBtn);
    root.dataset.state = state;
    const live = state === 'live';
    stopBtn.hidden = !live;
    startBtn.hidden = live || state === 'unsupported';
    deviceField.hidden = !live || deviceSelect.options.length < 2;
    recordBlock.hidden = !live || !canRecord();
    info.hidden = !live;
    startLabel.textContent = state === 'error' ? str.retry! : str.start!;
    startBtn.setAttribute('aria-disabled', String(state === 'requesting'));
    if (hadFocus) (live ? stopBtn : startBtn).focus();
    if (!live) {
      delete root.dataset.verdict;
      drawIdle();
      setMeter(-Infinity, -Infinity);
    }
  };

  const setMessage = (text: string) => {
    if (message.textContent !== text) message.textContent = text;
  };

  const canRecord = () => typeof MediaRecorder !== 'undefined' && pickMimeType((t) => MediaRecorder.isTypeSupported(t)) !== undefined;

  /* ---------------- Démarrage / arrêt ---------------- */
  async function start(deviceId?: string) {
    const id = ++startId;
    stop(false);
    setState('requesting');
    setMessage(str.requesting!);
    const processing = noiseBox.checked;
    let next: MediaStream;
    try {
      next = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: processing,
          noiseSuppression: processing,
          autoGainControl: processing,
        },
      });
    } catch (error) {
      if (id !== startId) return;
      // Un micro mémorisé qui n'existe plus : on réessaie avec celui par défaut.
      if (deviceId && micErrorKind(error) === 'nodevice') return start();
      setState('error');
      // Le message est dans une zone role=status : il est annoncé sans appel à announce() (sinon, lu deux fois).
      setMessage(str[`error.${micErrorKind(error)}`]!);
      return;
    }

    // Un autre démarrage a été lancé entre-temps : on libère ce flux tout de suite (sinon le micro resterait allumé).
    if (id !== startId) {
      next.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = next;
    const track = stream.getAudioTracks()[0]!;
    track.addEventListener('ended', () => {
      stop(false);
      setState('error');
      setMessage(str['error.ended']!);
    });

    ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    await listDevices(track);
    if (id !== startId) return;
    showInfo(track);
    waveColor = getComputedStyle(root).getPropertyValue('--color-action').trim() || waveColor;
    monitor.reset();
    setState('live');
    setMessage(str['verdict.waiting']!);
    loop();
  }

  function stop(resetUi = true) {
    cancelAnimationFrame(frame);
    recorder?.state === 'recording' && recorder.stop();
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    void ctx?.close();
    ctx = null;
    analyser = null;
    if (resetUi) {
      setState('idle');
      setMessage(str.idleHint!);
    }
  }

  async function listDevices(track: MediaStreamTrack) {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    const current = track.getSettings().deviceId;
    deviceSelect.innerHTML = '';
    devices.forEach((d, i) => {
      const option = new Option(d.label || fmt('deviceFallback', { n: i + 1 }), d.deviceId);
      option.selected = d.deviceId === current;
      deviceSelect.add(option);
    });
  }

  function showInfo(track: MediaStreamTrack) {
    const settings = track.getSettings();
    $('[data-info="label"]').textContent = track.label || '—';
    const rate = settings.sampleRate ?? ctx?.sampleRate;
    $('[data-info="rate"]').textContent = rate ? `${(rate / 1000).toLocaleString(document.documentElement.lang)} kHz` : '—';
    $('[data-info="channels"]').textContent = (settings.channelCount ?? 1) > 1 ? str.stereo! : str.mono!;
  }

  /* ---------------- Mesure et dessin ---------------- */
  function setMeter(rms: number, peak: number) {
    const pct = levelPercent(rms);
    fill.style.transform = `scaleX(${pct / 100})`;
    const peakPct = levelPercent(peak);
    peakMark.style.left = `calc(${peakPct}% - 3px)`;
    peakMark.style.opacity = peakPct > 0 ? '1' : '0';
    // Les lecteurs d'écran n'ont pas besoin de 60 mises à jour par seconde.
    const now = performance.now();
    if (now - lastAria > 500 || !Number.isFinite(rms)) {
      lastAria = now;
      const max = monitor.maxDb();
      meter.setAttribute('aria-valuenow', String(levelPercent(max)));
      meter.setAttribute(
        'aria-valuetext',
        fmt('levelText', { db: Number.isFinite(max) ? Math.round(max) : '−∞', verdict: str[`short.${verdict}`]! }),
      );
    }
  }

  const buffer = new Float32Array(2048);

  function loop() {
    if (!analyser) return;
    analyser.getFloatTimeDomainData(buffer);
    const rms = rmsDb(buffer);
    const peak = peakDb(buffer);
    monitor.push(rms, peak, performance.now());
    verdict = monitor.verdict();
    root.dataset.verdict = verdict;
    setMessage(str[`verdict.${verdict}`]!);
    setMeter(rms, peak);
    drawWave(buffer);
    frame = requestAnimationFrame(loop);
  }

  function sizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
  }

  function drawWave(data: Float32Array) {
    const g = canvas.getContext('2d');
    if (!g) return;
    if (canvas.width !== Math.round(canvas.clientWidth * (window.devicePixelRatio || 1))) sizeCanvas();
    const { width, height } = canvas;
    g.clearRect(0, 0, width, height);
    g.lineWidth = Math.max(1.5, (window.devicePixelRatio || 1) * 1.5);
    g.strokeStyle = waveColor;
    g.beginPath();
    const step = data.length / width;
    for (let x = 0; x < width; x++) {
      const v = data[Math.floor(x * step)] ?? 0;
      const y = height / 2 - v * (height / 2) * 0.95;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }

  function drawIdle() {
    drawWave(new Float32Array(canvas.clientWidth || 1));
  }

  /* ---------------- Enregistrement ---------------- */
  function record() {
    if (!stream || recorder?.state === 'recording') return;
    const mimeType = pickMimeType((t) => MediaRecorder.isTypeSupported(t));
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.addEventListener('dataavailable', (e) => e.data.size && chunks.push(e.data));
    recorder.addEventListener('stop', () => {
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = URL.createObjectURL(new Blob(chunks, { type: recorder?.mimeType || mimeType }));
      audio.src = recordingUrl;
      audio.hidden = false;
      recordBtn.setAttribute('aria-disabled', 'false');
      recordLabel.textContent = str.recordAgain!;
      announce(str.recorded!);
    });
    recorder.start();
    recordBtn.setAttribute('aria-disabled', 'true');
    let left = RECORD_SECONDS;
    recordLabel.textContent = fmt('recording', { s: left });
    const tick = window.setInterval(() => {
      left -= 1;
      if (left > 0 && recorder?.state === 'recording') {
        recordLabel.textContent = fmt('recording', { s: left });
      } else {
        window.clearInterval(tick);
        if (recorder?.state === 'recording') recorder.stop();
      }
    }, 1000);
  }

  /* ---------------- Branchements ---------------- */
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
    setState('unsupported');
    setMessage(str['error.unsupported']!);
    return;
  }

  startBtn.addEventListener('click', () => {
    if (startBtn.getAttribute('aria-disabled') === 'true') return;
    let saved: string | undefined;
    try {
      saved = localStorage.getItem(DEVICE_KEY) ?? undefined;
    } catch {}
    void start(saved);
  });
  stopBtn.addEventListener('click', () => {
    stop();
    startBtn.focus();
  });
  deviceSelect.addEventListener('change', () => {
    try {
      localStorage.setItem(DEVICE_KEY, deviceSelect.value);
    } catch {}
    void start(deviceSelect.value).then(() => deviceSelect.focus());
  });
  noiseBox.addEventListener('change', () => {
    if (stream) void start(deviceSelect.value || undefined);
  });
  recordBtn.addEventListener('click', () => {
    if (recordBtn.getAttribute('aria-disabled') !== 'true') record();
  });
  window.addEventListener('resize', () => !analyser && drawIdle());
  // Quitter la page libère le micro (le voyant du navigateur s'éteint).
  window.addEventListener('pagehide', () => stop(false));

  setState('idle');
}
