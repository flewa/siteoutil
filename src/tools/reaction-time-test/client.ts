import { announce } from '~/lib/client/announce';
import { onHit } from '~/lib/client/hit-input';
import { readStored as load, writeStored as save } from '~/lib/client/storage';
import { ATTEMPTS, LOCK_MS, parseBest, randomDelay, rate, stats, updateBest } from './logic';

const BEST_KEY = 'reaction-time:best';

/**
 * idle → waiting → go → recorded → waiting… (5 essais) → locked → done.
 * Clic pendant waiting → tooSoon (l'essai est repris). Page masquée pendant waiting ou go → paused.
 */
type State = 'idle' | 'waiting' | 'go' | 'tooSoon' | 'recorded' | 'paused' | 'locked' | 'done';

export function initReactionTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const num = new Intl.NumberFormat(document.documentElement.lang || 'en', { maximumFractionDigits: 0 });
  const ms = (v: number) => fmt('ms', { ms: num.format(v) });
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const stage = $<HTMLButtonElement>('[data-rt-stage]');
  const big = $('[data-rt-big]');
  const sub = $('[data-rt-sub]');
  const resultBox = $('[data-rt-result]');
  const clearBtn = $<HTMLButtonElement>('[data-rt-clear]');

  let state: State = 'idle';
  let times: number[] = [];
  let goAt = 0;
  let waitTimer = 0;
  let lockTimer = 0;
  let best = parseBest(load(BEST_KEY));

  const setText = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  function setState(next: State) {
    state = next;
    root.dataset.state = next;
    render();
  }

  function render() {
    const last = times[times.length - 1];
    const s = stats(times);
    const view: Record<State, [string, string]> = {
      idle: [str.start!, ''],
      waiting: [str.wait!, ''],
      go: [str.go!, ''],
      tooSoon: [str.tooSoon!, str.tooSoonSub!],
      recorded: [last === undefined ? '' : ms(last), str.next!],
      paused: [str.paused!, ''],
      locked: [s ? ms(s.average) : '', ''],
      done: [s ? ms(s.average) : '', str.again!],
    };
    const [b, u] = view[state];
    setText(big, b);
    setText(sub, u);
    // Essai en cours ; une fois mesuré (recorded) ou la série finie, l'essai qui vient d'être fait.
    const finished = state === 'recorded' || state === 'locked' || state === 'done';
    setText($('[data-stat="attempt"]'), `${Math.min(times.length + (finished ? 0 : 1), ATTEMPTS)} / ${ATTEMPTS}`);
    setText($('[data-stat="last"]'), last === undefined ? '—' : ms(last));
    setText($('[data-stat="average"]'), s ? ms(s.average) : '—');
  }

  /* ---------------- Déroulé ---------------- */
  function startWaiting() {
    clearTimeout(waitTimer);
    setState('waiting');
    waitTimer = window.setTimeout(showGo, randomDelay(Math.random()));
  }

  function showGo() {
    setState('go');
    goAt = performance.now();
    // Le signal est visible à l'image suivante : on part de là, pas du changement de style.
    requestAnimationFrame(() => {
      if (state === 'go') goAt = performance.now();
    });
    announce(str.go!);
  }

  function hit() {
    const now = performance.now();
    switch (state) {
      case 'idle':
      case 'done':
        times = [];
        resultBox.hidden = true;
        startWaiting();
        break;
      case 'waiting':
        clearTimeout(waitTimer);
        setState('tooSoon');
        announce(str.announceTooSoon!);
        break;
      case 'go':
        record(Math.max(0, now - goAt));
        break;
      case 'tooSoon':
      case 'recorded':
      case 'paused':
        startWaiting();
        break;
      case 'locked':
        break;
    }
  }

  function record(value: number) {
    times.push(value);
    announce(fmt('announceAttempt', { n: times.length, ms: num.format(Math.round(value)) }));
    if (times.length < ATTEMPTS) {
      setState('recorded');
      return;
    }
    setState('locked');
    showResult();
    lockTimer = window.setTimeout(() => setState('done'), LOCK_MS);
  }

  function showResult() {
    const s = stats(times)!;
    const step = updateBest(best, s.average);
    if (step.outcome !== 'kept') save(BEST_KEY, String(step.best));
    best = step.best;

    const score = fmt('resultTitle', { ms: num.format(s.average) });
    const rating = str[`rating.${rate(s.average)}`]!;
    const bestLine = fmt(`best.${step.outcome}`, { ms: num.format(step.best) });
    setText($('[data-rt-score]'), score);
    setText($('[data-rt-rating]'), rating);
    setText($('[data-rt-best]'), bestLine);
    setText($('[data-rt-median]'), ms(s.median));
    setText($('[data-rt-fastest]'), ms(s.best));
    setText($('[data-rt-slowest]'), ms(s.worst));
    $('[data-rt-attempts]').replaceChildren(
      ...times.map((t, i) => {
        const li = document.createElement('li');
        li.textContent = fmt('attemptItem', { n: i + 1, ms: num.format(Math.round(t)) });
        return li;
      }),
    );
    resultBox.hidden = false;
    clearBtn.hidden = false;
    announce(`${score}. ${rating} ${bestLine}`);
  }

  function stop() {
    if (state === 'idle' || state === 'done' || state === 'locked') return;
    clearTimeout(waitTimer);
    clearTimeout(lockTimer);
    times = [];
    setState('idle');
    announce(str.stopped!);
  }

  onHit(stage, hit);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') stop();
  });

  // Onglet masqué : le chrono ne veut plus rien dire, l'essai en cours est mis en pause.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state === 'waiting' || state === 'go')) {
      clearTimeout(waitTimer);
      setState('paused');
    }
  });

  clearBtn.addEventListener('click', () => {
    best = undefined;
    save(BEST_KEY, null);
    clearBtn.hidden = true;
    setText($('[data-rt-best]'), '');
    stage.focus();
    announce(str.bestCleared!);
  });

  clearBtn.hidden = best === undefined;
  render();
}
