import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import {
  PALETTE,
  SPIN_MS,
  colorIndex,
  cryptoUint32,
  easeOut,
  parseEntries,
  randomInt,
  randomUnit,
  removeOnce,
  shortLabel,
  shuffle,
  sortEntries,
  targetRotation,
} from './logic';

const ENTRIES_KEY = 'wheel:entries';
const AUTO_KEY = 'wheel:auto-remove';
const HISTORY_MAX = 20;

export function initWheelSpinner(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const plurals = new Intl.PluralRules(locale);
  const countText = (n: number) => fmt(`count.${plurals.select(n) === 'one' ? 'one' : 'other'}`, { n });
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const canvas = $<HTMLCanvasElement>('[data-wheel-canvas]');
  const ctx = canvas.getContext('2d');
  const spinBtn = $<HTMLButtonElement>('[data-wheel-spin]');
  const spinLabel = $('[data-wheel-spin-label]');
  const few = $('[data-wheel-few]');
  const resultBox = $('[data-wheel-result]');
  const winnerEl = $('[data-wheel-winner]');
  const flash = $('[data-wheel-flash]');
  const removeBtn = $<HTMLButtonElement>('[data-wheel-remove]');
  const textarea = $<HTMLTextAreaElement>('[data-wheel-entries]');
  const count = $('[data-wheel-count]');
  const auto = $<HTMLInputElement>('[data-wheel-auto]');
  const tools = [$<HTMLButtonElement>('[data-wheel-shuffle]'), $<HTMLButtonElement>('[data-wheel-sort]'), $<HTMLButtonElement>('[data-wheel-clear]')];
  const notice = $('[data-wheel-notice]');
  const history = $('[data-wheel-history]');
  const historyList = $('[data-wheel-history-list]');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let entries: string[] = [];
  let rotation = 0;
  let spinning = false;
  let winner: string | null = null;
  let beforeClear: string | null = null;
  let saveTimer = 0;

  /* ---------------- Dessin ---------------- */
  function draw() {
    if (!ctx) return;
    const css = canvas.clientWidth || 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.round(css * dpr);
    if (canvas.width !== size) canvas.width = canvas.height = size;

    const style = getComputedStyle(root);
    const rim = style.getPropertyValue('--color-border-strong').trim() || '#4b5263';
    const surface = style.getPropertyValue('--color-surface').trim() || '#ffffff';
    const muted = style.getPropertyValue('--color-text-muted').trim() || '#4b5263';
    const sunken = style.getPropertyValue('--color-surface-sunken').trim() || '#e6e9ef';

    const c = size / 2;
    const r = c - 2 * dpr;
    ctx.clearRect(0, 0, size, size);
    const n = entries.length;

    if (n === 0) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fillStyle = sunken;
      ctx.fill();
      ctx.fillStyle = muted;
      ctx.font = `600 ${Math.round(16 * dpr)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(str.wheelEmpty!, c, c);
    } else {
      const seg = (Math.PI * 2) / n;
      // Taille du texte : bornée par l'épaisseur de la part au milieu du rayon et par le rayon lui-même.
      const fontPx = Math.max(9 * dpr, Math.min(r * 0.085, seg * r * 0.55 * 0.8));
      const showLabels = seg * r * 0.6 >= 9 * dpr;
      for (let i = 0; i < n; i++) {
        const start = -Math.PI / 2 + i * seg;
        const color = PALETTE[colorIndex(i, n)]!;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.arc(c, c, r, start, start + seg);
        ctx.closePath();
        ctx.fillStyle = color.fill;
        ctx.fill();
        if (n > 1) {
          ctx.strokeStyle = surface;
          ctx.lineWidth = Math.max(1, dpr);
          ctx.stroke();
        }
        if (!showLabels) continue;
        ctx.save();
        ctx.translate(c, c);
        ctx.rotate(start + seg / 2);
        ctx.fillStyle = color.text;
        ctx.font = `600 ${Math.round(fontPx)}px system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortLabel(entries[i]!), r * 0.92, 0, r * 0.7);
        ctx.restore();
      }
    }

    // Moyeu et bord.
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, r * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.stroke();
  }

  function setRotation(deg: number) {
    rotation = deg;
    canvas.style.transform = `rotate(${deg}deg)`;
  }

  /* ---------------- Liste ---------------- */
  function refresh() {
    entries = parseEntries(textarea.value);
    setText(count, countText(entries.length));
    canvas.setAttribute('aria-label', entries.length ? fmt('wheelLabel', { count: countText(entries.length) }) : str.wheelEmpty!);
    const canSpin = entries.length >= 2;
    few.hidden = canSpin;
    // Une description masquée serait quand même lue : on ne la relie au bouton que lorsqu'elle s'affiche.
    if (canSpin) spinBtn.removeAttribute('aria-describedby');
    else spinBtn.setAttribute('aria-describedby', few.id);
    if (!spinning) spinBtn.setAttribute('aria-disabled', String(!canSpin));
    draw();
  }

  function setList(list: string[]) {
    textarea.value = list.join('\n');
    onEdit();
  }

  function onEdit() {
    refresh();
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => writeStored(ENTRIES_KEY, textarea.value), 300);
  }

  function setText(el: Element, text: string) {
    if (el.textContent !== text) el.textContent = text;
  }

  textarea.addEventListener('input', () => {
    notice.hidden = true;
    flash.hidden = true;
    onEdit();
  });

  /* ---------------- Rotation ---------------- */
  function setSpinning(on: boolean) {
    spinning = on;
    root.dataset.state = on ? 'spinning' : 'ready';
    textarea.readOnly = on;
    setText(spinLabel, on ? str.spinning! : str.spin!);
    spinBtn.setAttribute('aria-disabled', String(on || entries.length < 2));
    for (const b of [...tools, removeBtn]) b.setAttribute('aria-disabled', String(on));
  }

  function spin() {
    if (spinning || entries.length < 2) return;
    const list = [...entries];
    const n = list.length;
    const index = randomInt(n, cryptoUint32);
    // Arrêt quelque part dans la part, jamais pile sur un bord.
    const offset = 0.1 + 0.8 * randomUnit(cryptoUint32);
    const from = rotation;
    const to = targetRotation(from, index, n, offset);
    const duration = reduceMotion.matches ? 0 : SPIN_MS;
    setSpinning(true);
    resultBox.hidden = true;
    flash.hidden = true;

    const done = () => {
      setRotation(to);
      setSpinning(false);
      // Le résultat est le tirage ; targetRotation garantit qu'il s'arrête sous le pointeur (tests unitaires).
      finish(list[index]!);
    };
    if (duration === 0) {
      done();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / duration;
      if (t >= 1) return done();
      setRotation(from + (to - from) * easeOut(t));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function finish(name: string) {
    winner = name;
    setText(winnerEl, name);
    setText(flash, name);
    resultBox.hidden = false;
    flash.hidden = false;
    announce(fmt('announceWinner', { name }));
    addHistory(name);
    if (auto.checked) {
      removeBtn.hidden = true;
      setList(removeOnce(entries, name));
    } else {
      removeBtn.hidden = false;
    }
  }

  function addHistory(name: string) {
    const li = document.createElement('li');
    li.textContent = name;
    historyList.prepend(li);
    while (historyList.children.length > HISTORY_MAX) historyList.lastElementChild!.remove();
    history.hidden = false;
  }

  const enabled = (b: HTMLElement) => b.getAttribute('aria-disabled') !== 'true';

  spinBtn.addEventListener('click', () => enabled(spinBtn) && spin());
  canvas.addEventListener('click', spin);

  removeBtn.addEventListener('click', () => {
    if (!enabled(removeBtn) || winner === null) return;
    setList(removeOnce(entries, winner));
    removeBtn.hidden = true;
    // Le bouton disparaît : le focus revient au bouton principal.
    spinBtn.focus();
    announce(fmt('removed', { name: winner }));
  });

  auto.addEventListener('change', () => writeStored(AUTO_KEY, auto.checked ? '1' : '0'));

  /* ---------------- Outils de liste ---------------- */
  const [shuffleBtn, sortBtn, clearBtn] = tools as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
  shuffleBtn.addEventListener('click', () => enabled(shuffleBtn) && setList(shuffle(entries, cryptoUint32)));
  sortBtn.addEventListener('click', () => enabled(sortBtn) && setList(sortEntries(entries, locale)));
  clearBtn.addEventListener('click', () => {
    if (!enabled(clearBtn) || textarea.value.trim() === '') return;
    beforeClear = textarea.value;
    setList([]);
    notice.hidden = false;
    announce(str.cleared!);
  });
  $('[data-wheel-undo]').addEventListener('click', () => {
    if (beforeClear === null) return;
    textarea.value = beforeClear;
    beforeClear = null;
    onEdit();
    notice.hidden = true;
    textarea.focus();
    announce(str.restored!);
  });

  $('[data-wheel-history-clear]').addEventListener('click', () => {
    historyList.replaceChildren();
    history.hidden = true;
    spinBtn.focus();
  });

  /* ---------------- Démarrage ---------------- */
  const stored = readStored(ENTRIES_KEY);
  if (stored !== null) textarea.value = stored;
  auto.checked = readStored(AUTO_KEY) === '1';
  refresh();
  // Redessin seulement si la taille a vraiment changé (le premier appel suit le dessin initial).
  let drawnFor = canvas.clientWidth;
  new ResizeObserver(() => {
    const w = canvas.clientWidth;
    if (w === drawnFor) return;
    drawnFor = w;
    draw();
  }).observe(canvas);
  // Le thème change les couleurs du bord et du moyeu.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
}
