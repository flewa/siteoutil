import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { WIN_VALUE, isOver, isSize, move, newGame, parseGame, type Direction, type Game, type Size, type Tile } from './logic';

const GAME_KEY = 'game-2048:game';
const BEST_KEY = 'game-2048:best';
const SLIDE_MS = 110;
const SWIPE_MIN = 24;

const KEYS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  // Position physique : W A S D en QWERTY, Z Q S D en AZERTY.
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

const isFormField = (el: Element | null) => !!el && el.matches('input, select, textarea, [contenteditable]');

export function init2048(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const nf = new Intl.NumberFormat(locale);
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const board = $('[data-g48-board]');
  const cellsEl = $('[data-g48-cells]');
  const tilesEl = $('[data-g48-tiles]');
  const tbody = $('[data-g48-table] tbody');
  const scoreEl = $('[data-g48-score]');
  const bestEl = $('[data-g48-best]');
  const sizeSel = $<HTMLSelectElement>('[data-g48-size]');
  const undoBtn = $<HTMLButtonElement>('[data-g48-undo]');
  const overlay = $('[data-g48-overlay]');
  const overlayText = $('[data-g48-overlay-text]');
  const overlayBtn = $<HTMLButtonElement>('[data-g48-overlay-btn]');

  const rand = () => Math.random();
  let game: Game;
  let previous: Game | null = null;
  let best: Partial<Record<Size, number>> = {};
  const els = new Map<number, HTMLElement>();
  let busyUntil = 0;

  try {
    const saved = JSON.parse(readStored(BEST_KEY) ?? '{}') as Record<string, unknown>;
    for (const [k, v] of Object.entries(saved)) if (isSize(Number(k)) && typeof v === 'number') best[Number(k) as Size] = v;
  } catch {
    best = {};
  }

  const save = () => writeStored(GAME_KEY, JSON.stringify(game));

  /* ---------------- Affichage ---------------- */
  function drawCells() {
    board.style.setProperty('--size', String(game.size));
    cellsEl.replaceChildren(
      ...Array.from({ length: game.size * game.size }, (_, i) => {
        const span = document.createElement('span');
        span.style.setProperty('--r', String(Math.floor(i / game.size)));
        span.style.setProperty('--c', String(i % game.size));
        return span;
      }),
    );
  }

  function tileEl(tile: Tile, extra = ''): HTMLElement {
    const el = document.createElement('div');
    el.className = `tile ${extra}`.trim();
    place(el, tile);
    return el;
  }

  function place(el: HTMLElement, tile: Tile) {
    el.style.setProperty('--r', String(tile.row));
    el.style.setProperty('--c', String(tile.col));
    el.dataset.v = String(tile.value);
    el.dataset.digits = String(String(tile.value).length);
    el.classList.toggle('is-huge', tile.value > WIN_VALUE);
    el.textContent = String(tile.value);
  }

  /** Redessine toutes les tuiles sans animation (chargement, nouvelle partie, annulation). */
  function drawAll() {
    els.clear();
    tilesEl.replaceChildren(
      ...game.tiles.map((t) => {
        const el = tileEl(t);
        els.set(t.id, el);
        return el;
      }),
    );
  }

  function drawTable() {
    const rows: HTMLTableRowElement[] = [];
    for (let r = 0; r < game.size; r++) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = fmt('row', { n: r + 1 });
      tr.append(th);
      for (let c = 0; c < game.size; c++) {
        const td = document.createElement('td');
        const tile = game.tiles.find((t) => t.row === r && t.col === c);
        td.textContent = tile ? String(tile.value) : str.empty!;
        tr.append(td);
      }
      rows.push(tr);
    }
    tbody.replaceChildren(...rows);
  }

  function drawScores() {
    scoreEl.textContent = nf.format(game.score);
    bestEl.textContent = nf.format(Math.max(best[game.size] ?? 0, game.score));
    undoBtn.disabled = previous === null;
  }

  function showOverlay(kind: 'won' | 'over' | null) {
    overlay.hidden = kind === null;
    if (!kind) return;
    overlayText.textContent = kind === 'won' ? str.won! : fmt('over', { score: nf.format(game.score) });
    overlayBtn.textContent = kind === 'won' ? str.keepPlaying! : str.tryAgain!;
    overlayBtn.dataset.action = kind;
  }

  function refresh() {
    drawScores();
    drawTable();
    if (game.won && !game.keepPlaying) showOverlay('won');
    else if (isOver(game)) showOverlay('over');
    else showOverlay(null);
  }

  /* ---------------- Coups ---------------- */
  function play(dir: Direction) {
    if (!overlay.hidden) return;
    const now = performance.now();
    // Coups très rapprochés : la glissade précédente est terminée net, puis on joue.
    if (now < busyUntil) drawAll();
    const before = game;
    const result = move(game, dir, rand);
    if (!result.moved) {
      announce(str.noMove!);
      return;
    }
    previous = before;
    game = result.game;

    // Les tuiles absorbées glissent vers la case de fusion puis disparaissent.
    for (const t of result.absorbed) {
      const el = els.get(t.id);
      if (!el) continue;
      els.delete(t.id);
      place(el, { ...t, value: Number(el.dataset.v) });
      setTimeout(() => el.remove(), SLIDE_MS);
    }
    for (const t of game.tiles) {
      const el = els.get(t.id);
      if (el) place(el, t);
      else {
        const born = tileEl(t, result.merged.includes(t.id) ? 'is-merged' : t.id === result.spawned?.id ? 'is-new' : '');
        els.set(t.id, born);
        tilesEl.append(born);
      }
    }
    busyUntil = now + SLIDE_MS;

    const record = game.score > (best[game.size] ?? 0);
    if (record) {
      best[game.size] = game.score;
      writeStored(BEST_KEY, JSON.stringify(best));
    }
    save();
    const wasWon = before.won;
    refresh();
    const dirName = str[`dir.${dir}`]!;
    let message = result.gained
      ? fmt('moveGain', { dir: dirName, gained: nf.format(result.gained), score: nf.format(game.score) })
      : fmt('moveNoGain', { dir: dirName, score: nf.format(game.score) });
    if (game.won && !wasWon) message += ` ${str.won}`;
    else if (!overlay.hidden) message += ` ${overlayText.textContent}`;
    announce(message);
    if (!overlay.hidden) overlayBtn.focus();
  }

  function start(size: Size) {
    game = newGame(size, rand);
    previous = null;
    drawCells();
    drawAll();
    refresh();
    save();
  }

  /* ---------------- Commandes ---------------- */
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-g48-dir]')) {
    btn.addEventListener('click', () => play(btn.dataset.g48Dir as Direction));
  }

  let boardVisible = true;
  new IntersectionObserver(([entry]) => (boardVisible = !!entry?.isIntersecting)).observe(board);

  document.addEventListener('keydown', (e) => {
    const dir = KEYS[e.code];
    if (!dir || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const target = document.activeElement;
    // Les flèches jouent quand rien d'autre ne les attend : focus sur la page ou dans le jeu (pas dans un champ).
    const free = !target || target === document.body || (root.contains(target) && !isFormField(target));
    if (!free || !boardVisible) return;
    e.preventDefault();
    play(dir);
  });

  let swipe: { x: number; y: number; id: number } | null = null;
  board.addEventListener('pointerdown', (e) => {
    if (!overlay.hidden) return;
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  board.addEventListener('pointerup', (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
    play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  board.addEventListener('pointercancel', () => (swipe = null));

  $('[data-g48-new]').addEventListener('click', () => start(game.size));
  undoBtn.addEventListener('click', () => {
    if (!previous) return;
    game = previous;
    previous = null;
    drawAll();
    refresh();
    save();
  });
  overlayBtn.addEventListener('click', () => {
    if (overlayBtn.dataset.action === 'won') {
      game = { ...game, keepPlaying: true };
      save();
      refresh();
      board.focus();
    } else start(game.size);
  });
  sizeSel.addEventListener('change', () => {
    const size = Number(sizeSel.value);
    if (isSize(size)) start(size);
  });

  board.tabIndex = -1;

  /* ---------------- Démarrage ---------------- */
  let saved: Game | null = null;
  try {
    saved = parseGame(JSON.parse(readStored(GAME_KEY) ?? 'null'));
  } catch {
    saved = null;
  }
  if (saved) {
    game = saved;
    sizeSel.value = String(saved.size);
    drawCells();
    drawAll();
    refresh();
  } else start(4);
}
