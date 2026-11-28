import { announce } from '~/lib/client/announce';
import { downloadBlob } from '~/lib/client/download';
import { mediaErrorKind } from '~/lib/client/media';
import { FrameCounter, describeResolution, lightingVerdict, lumaStats, qualityConstraints, type Quality } from './logic';

type State = 'idle' | 'requesting' | 'live' | 'error' | 'unsupported';

const PREFS_KEY = 'webcam-test-prefs';

interface Prefs {
  deviceId?: string;
  quality?: Quality;
  mirror?: boolean;
}

/** Compte image par image quand le navigateur le permet (pas encore partout) ; sinon on lit la valeur annoncée. */
const HAS_FRAME_CALLBACK = typeof HTMLVideoElement !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

export function initWebcamTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const video = $<HTMLVideoElement>('[data-cam-video]');
  const placeholder = $('[data-cam-placeholder]');
  const startBtn = $<HTMLButtonElement>('[data-cam-start]');
  const startLabel = $('[data-cam-start-label]');
  const message = $('[data-cam-message]');
  const controls = $('[data-cam-controls]');
  const settings = $('[data-cam-settings]');
  const stats = $('[data-cam-stats]');
  const stopBtn = $<HTMLButtonElement>('[data-cam-stop]');
  const photoBtn = $<HTMLButtonElement>('[data-cam-photo]');
  const mirrorBox = $<HTMLInputElement>('[data-cam-mirror]');
  const deviceField = $('[data-cam-device-field]');
  const deviceSelect = $<HTMLSelectElement>('[data-cam-device]');
  const qualitySelect = $<HTMLSelectElement>('[data-cam-quality]');

  let stream: MediaStream | null = null;
  let startId = 0;
  let frameHandle = 0;
  let lightTimer = 0;
  const counter = new FrameCounter();
  const sample = document.createElement('canvas');
  sample.width = 64;
  sample.height = 36;

  /* ---------------- Préférences ---------------- */
  const loadPrefs = (): Prefs => {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Prefs;
    } catch {
      return {};
    }
  };
  const savePrefs = () => {
    try {
      const prefs: Prefs = { deviceId: deviceSelect.value || undefined, quality: qualitySelect.value as Quality, mirror: mirrorBox.checked };
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  };
  const prefs = loadPrefs();
  // Une valeur inconnue (ancienne version, stockage modifié) viderait la liste : on ne garde que les options existantes.
  if (prefs.quality && [...qualitySelect.options].some((o) => o.value === prefs.quality)) qualitySelect.value = prefs.quality;
  if (prefs.mirror === false) mirrorBox.checked = false;
  video.classList.toggle('is-mirrored', mirrorBox.checked);

  /* ---------------- États ---------------- */
  const setMessage = (text: string) => {
    if (message.textContent !== text) message.textContent = text;
  };

  function setState(state: State) {
    const focusInside = root.contains(document.activeElement) && document.activeElement !== document.body;
    root.dataset.state = state;
    const live = state === 'live';
    video.hidden = !live;
    placeholder.hidden = live;
    controls.hidden = !live;
    settings.hidden = !live;
    stats.hidden = !live;
    deviceField.hidden = deviceSelect.options.length < 2;
    startBtn.hidden = state === 'unsupported';
    startBtn.setAttribute('aria-disabled', String(state === 'requesting'));
    startLabel.textContent = state === 'error' ? str.retry! : str.start!;
    // Le bouton qui avait le focus peut disparaître : on le pose sur le bouton utile suivant.
    if (focusInside && (document.activeElement as HTMLElement).offsetParent === null) (live ? photoBtn : startBtn).focus();
  }

  /* ---------------- Démarrage / arrêt ---------------- */
  async function start(deviceId?: string) {
    const id = ++startId;
    stop(false);
    setState('requesting');
    setMessage(str.requesting!);
    let next: MediaStream;
    try {
      next = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          ...qualityConstraints(qualitySelect.value as Quality),
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
        },
      });
    } catch (error) {
      if (id !== startId) return;
      // Une caméra mémorisée qui n'existe plus : on réessaie avec celle par défaut.
      if (deviceId && mediaErrorKind(error) === 'nodevice') return start();
      setState('error');
      setMessage(str[`error.${mediaErrorKind(error)}`]!);
      return;
    }
    // Un autre démarrage a été lancé entre-temps : on libère ce flux (sinon la caméra resterait allumée).
    if (id !== startId) {
      next.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = next;
    const track = stream.getVideoTracks()[0]!;
    track.addEventListener('ended', () => {
      stop(false);
      setState('error');
      setMessage(str['error.ended']!);
    });

    video.srcObject = stream;
    await video.play().catch(() => undefined);
    await listDevices(track);
    if (id !== startId) return;

    setState('live');
    setMessage(str.live!);
    showStaticStats(track);
    counter.reset();
    watchFrames();
    lightTimer = window.setInterval(measureLight, 500);
  }

  function stop(resetUi = true) {
    if (frameHandle && HAS_FRAME_CALLBACK) video.cancelVideoFrameCallback(frameHandle);
    frameHandle = 0;
    window.clearInterval(lightTimer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    if (resetUi) {
      setState('idle');
      setMessage(str.idleHint!);
    }
  }

  async function listDevices(track: MediaStreamTrack) {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    const current = track.getSettings().deviceId;
    deviceSelect.innerHTML = '';
    devices.forEach((d, i) => {
      const option = new Option(d.label || fmt('cameraFallback', { n: i + 1 }), d.deviceId);
      option.selected = d.deviceId === current;
      deviceSelect.add(option);
    });
  }

  /* ---------------- Mesures ---------------- */
  const setStat = (name: string, text: string) => {
    const el = $(`[data-stat="${name}"]`);
    if (el.textContent !== text) el.textContent = text;
  };

  function showStaticStats(track: MediaStreamTrack) {
    const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities;
    const maxW = caps.width?.max;
    const maxH = caps.height?.max;
    if (maxW && maxH) {
      const r = describeResolution(maxW, maxH);
      setStat('max', r.name ? `${r.size} (${r.name})` : r.size);
    } else {
      setStat('max', str.unknown!);
    }
    setStat('fps', str.measuring!);
    setStat('lighting', str.measuring!);
    updateResolution();
  }

  function updateResolution() {
    if (!video.videoWidth) return;
    const r = describeResolution(video.videoWidth, video.videoHeight);
    setStat('resolution', r.name ? `${r.size} (${r.name})` : r.size);
  }

  function watchFrames() {
    if (HAS_FRAME_CALLBACK) {
      const onFrame = (now: number) => {
        counter.frame(now);
        frameHandle = video.requestVideoFrameCallback(onFrame);
      };
      frameHandle = video.requestVideoFrameCallback(onFrame);
    }
  }

  function measureLight() {
    if (!stream || !video.videoWidth) return;
    updateResolution();
    const fps = HAS_FRAME_CALLBACK ? counter.fps() : Math.round(stream.getVideoTracks()[0]?.getSettings().frameRate ?? 0);
    if (fps > 0) setStat('fps', fmt('stat.fpsValue', { fps }));
    const g = sample.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    g.drawImage(video, 0, 0, sample.width, sample.height);
    const verdict = lightingVerdict(lumaStats(g.getImageData(0, 0, sample.width, sample.height).data));
    setStat('lighting', str[`lighting.${verdict}`]!);
  }

  /* ---------------- Photo ---------------- */
  function takePhoto() {
    if (!video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const g = canvas.getContext('2d')!;
    // La photo est enregistrée telle qu'on la voit à l'écran.
    if (mirrorBox.checked) {
      g.translate(canvas.width, 0);
      g.scale(-1, 1);
    }
    g.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `${str.photoFile}.png`);
      announce(str.photoSaved!);
    }, 'image/png');
  }

  /* ---------------- Branchements ---------------- */
  if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
    setState('unsupported');
    setMessage(str['error.unsupported']!);
    return;
  }

  startBtn.addEventListener('click', () => {
    if (startBtn.getAttribute('aria-disabled') !== 'true') void start(loadPrefs().deviceId);
  });
  stopBtn.addEventListener('click', () => {
    stop();
    startBtn.focus();
  });
  photoBtn.addEventListener('click', takePhoto);
  mirrorBox.addEventListener('change', () => {
    video.classList.toggle('is-mirrored', mirrorBox.checked);
    savePrefs();
  });
  deviceSelect.addEventListener('change', () => {
    savePrefs();
    void start(deviceSelect.value).then(() => deviceSelect.focus());
  });
  qualitySelect.addEventListener('change', () => {
    savePrefs();
    void start(deviceSelect.value || undefined).then(() => qualitySelect.focus());
  });
  video.addEventListener('resize', updateResolution);
  window.addEventListener('pagehide', () => stop(false));

  setState('idle');
}
