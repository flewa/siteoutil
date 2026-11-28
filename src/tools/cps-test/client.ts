import { announce } from '~/lib/client/announce';
import { CpsRun, DEFAULT_DURATION, LOCK_MS, TYPICAL, isDuration, parseBests, rate, updateBest, type Bests, type CpsResult, type Duration } from './logic';

const BESTS_KEY = 'cps-test:bests';
const DURATION_KEY = 'cps-test:duration';

/** idle : en attente du premier clic ; running : chrono lancé ; locked : fin, clics ignorés ; done : prêt à relancer. */
type State = 'idle' | 'running' | 'locked' | 'done';

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : le record ne sera pas gardé */
  }
}

export function initCpsTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const plurals = new Intl.PluralRules(locale);
  const count = (key: 'clicks' | 'seconds', n: number) => fmt(`${key}.${plurals.select(n) === 'one' ? 'one' : 'other'}`, { n });
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const tenth = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="cps-duration"]')];
  const area = $<HTMLButtonElement>('[data-cps-area]');
  const big = $('[data-cps-big]');
  const sub = $('[data-cps-sub]');
  const statTime = $('[data-stat="time"]');
  const statClicks = $('[data-stat="clicks"]');
  const statCps = $('[data-stat="cps"]');
  const resultBox = $('[data-cps-result]');
  const clearBtn = $<HTMLButtonElement>('[data-cps-clear]');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state: State = 'idle';
  let duration: Duration = DEFAULT_DURATION;
  let run = new CpsRun(duration);
  let bests: Bests = parseBests(load(BESTS_KEY));
  let frame = 0;
  let endTimer = 0;
  let lockTimer = 0;
  let lastCps = 0;
  /** Un appui clavier vient d'être compté : le « click » qu'il déclenche ne doit pas compter une 2e fois. */
  let keyHit = false;

  const setText = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  function setState(next: State) {
    state = next;
    root.dataset.state = next;
  }

  function renderStats(now: number) {
    setText(statTime, fmt('timeValue', { v: tenth.format(run.remaining(now) / 1000) }));
    setText(statClicks, String(run.clicks));
    setText(statCps, tenth.format(run.liveCps(now)));
  }

  function renderArea() {
    if (state === 'idle') {
      setText(big, str.start!);
      setText(sub, '');
    } else if (state === 'running') {
      setText(big, String(run.clicks));
      setText(sub, '');
    } else {
      setText(big, `${num.format(lastCps)} CPS`);
      setText(sub, state === 'locked' ? str.timeUp! : str.again!);
    }
  }

  function loop() {
    if (state !== 'running') return;
    renderStats(performance.now());
    frame = requestAnimationFrame(loop);
  }

  /* ---------------- Clics ---------------- */
  function hit() {
    if (state === 'locked') return;
    if (state === 'done' || state === 'idle') {
      if (state === 'done') reset();
      setState('running');
      resultBox.hidden = true;
      run.hit(performance.now());
      endTimer = window.setTimeout(finish, duration * 1000);
      frame = requestAnimationFrame(loop);
    } else if (!run.hit(performance.now())) {
      return;
    }
    renderArea();
    setText(statClicks, String(run.clicks));
    if (!reduceMotion.matches) area.animate([{ transform: 'scale(0.985)' }, { transform: 'none' }], { duration: 90 });
  }

  // Souris : mousedown, émis pour chaque bouton (pointerdown ne l'est pas quand un autre bouton est encore enfoncé).
  area.addEventListener('mousedown', (e) => {
    // Le clic du milieu ne doit pas lancer le défilement automatique.
    if (e.button === 1) e.preventDefault();
    hit();
  });
  // Doigt et stylet : pointerdown ; preventDefault supprime le mousedown d'émulation qui suivrait.
  area.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    hit();
  });
  area.addEventListener('contextmenu', (e) => e.preventDefault());
  area.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    keyHit = true;
    if (!e.repeat) hit();
  });
  area.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') setTimeout(() => (keyHit = false), 0);
  });
  // Touche relâchée ailleurs (le focus est parti) : le keyup ne viendra jamais ici.
  area.addEventListener('blur', () => (keyHit = false));
  // Clic sans pointeur ni touche (ex. activation par un lecteur d'écran) : detail vaut 0.
  area.addEventListener('click', (e) => {
    if (e.detail !== 0 || keyHit) return;
    hit();
  });

  /* ---------------- Fin ---------------- */
  function finish() {
    if (state !== 'running') return;
    cancelAnimationFrame(frame);
    const result = run.result();
    lastCps = result.cps;
    setState('locked');
    renderStats(Number.POSITIVE_INFINITY);
    setText(statCps, num.format(result.cps));
    renderArea();
    const summary = showResult(result);
    announce(summary);
    lockTimer = window.setTimeout(() => {
      setState('done');
      renderArea();
    }, LOCK_MS);
  }

  function showResult(r: CpsResult): string {
    const seconds = count('seconds', r.duration);
    const [min, max] = TYPICAL[r.duration];
    const step = updateBest(bests, r.duration, r.cps);
    if (step.outcome !== 'kept') {
      bests = step.bests;
      save(BESTS_KEY, JSON.stringify(bests));
    }

    const score = fmt(`resultCps.${plurals.select(r.cps) === 'one' ? 'one' : 'other'}`, { cps: num.format(r.cps) });
    const line = fmt('resultLine', { clicks: count('clicks', r.clicks), seconds });
    const rating = fmt(`rating.${rate(r.duration, r.cps)}`, { seconds, min: num.format(min), max: num.format(max) });
    const best = step.best === undefined ? '' : fmt(`best.${step.outcome}`, { seconds, cps: num.format(step.best) });

    setText($('[data-cps-score]'), score);
    setText($('[data-cps-line]'), line);
    setText($('[data-cps-rating]'), rating);
    setText($('[data-cps-best]'), best);

    // La régularité n'a pas de sens sur 1 seconde.
    const regularity = $('[data-cps-regularity]');
    regularity.hidden = r.duration < 5;
    if (!regularity.hidden) {
      const bars = $('[data-cps-bars]');
      const peak = Math.max(1, ...r.perSecond);
      bars.replaceChildren(
        ...r.perSecond.map((n) => {
          const bar = document.createElement('span');
          bar.style.height = `${(n / peak) * 100}%`;
          return bar;
        }),
      );
      setText(
        $('[data-cps-spread]'),
        fmt('spread', { max: count('clicks', Math.max(...r.perSecond)), min: count('clicks', Math.min(...r.perSecond)) }),
      );
    }

    resultBox.hidden = false;
    clearBtn.hidden = Object.keys(bests).length === 0;
    return [score, line, rating, best].filter(Boolean).join(' ');
  }

  /* ---------------- Remise à zéro ---------------- */
  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(endTimer);
    clearTimeout(lockTimer);
    run = new CpsRun(duration);
    setState('idle');
    renderStats(performance.now());
    renderArea();
  }

  function stop() {
    if (state !== 'running') return;
    reset();
    announce(str.stopped!);
  }

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') stop();
  });

  for (const radio of radios) {
    radio.addEventListener('change', () => {
      const d = Number(radio.value);
      if (!radio.checked || !isDuration(d)) return;
      duration = d;
      save(DURATION_KEY, String(d));
      resultBox.hidden = true;
      reset();
    });
  }

  clearBtn.addEventListener('click', () => {
    bests = {};
    save(BESTS_KEY, null);
    clearBtn.hidden = true;
    setText($('[data-cps-best]'), '');
    // Le bouton disparaît : la zone de clic reprend le focus.
    area.focus();
    announce(str.bestsCleared!);
  });

  /* ---------------- Démarrage ---------------- */
  const stored = Number(load(DURATION_KEY));
  if (isDuration(stored) && stored !== duration) {
    duration = stored;
    for (const radio of radios) radio.checked = Number(radio.value) === stored;
    run = new CpsRun(duration);
  }
  clearBtn.hidden = Object.keys(bests).length === 0;
  renderStats(performance.now());
}
