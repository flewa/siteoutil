import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { formatTime } from '~/lib/format-time';
import { LAYOUTS, LAYOUT_SLOTS, findPair, freeIndexes, isFree, matches, newDeal, reshuffle, type Face, type Layout, type Slot } from './logic';

const GAME_KEY = 'mahjong:game';
/** Grands caractères chinois des vents et dragons, et petits signes des familles. */
const WIND = ['東', '南', '西', '北'];
const DRAGON = ['中', '發', '白'];
const FAMILY = { dots: '筒', bamboo: '索', characters: '萬' } as const;

interface Saved {
  layout: Layout;
  faces: string[];
  present: boolean[];
  history: [number, number][];
  elapsed: number;
}

const encodeFace = (f: Face) => `${f.suit}:${f.rank}`;
function decodeFace(s: unknown): Face | null {
  if (typeof s !== 'string') return null;
  const [suit, rank] = s.split(':');
  const r = Number(rank);
  if (!['dots', 'bamboo', 'characters', 'wind', 'dragon', 'flower', 'season'].includes(suit!) || !Number.isInteger(r) || r < 1 || r > 9) return null;
  return { suit: suit as Face['suit'], rank: r };
}

const isLayout = (v: unknown): v is Layout => LAYOUTS.includes(v as Layout);

export function initMahjong(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const board = $('[data-mj-board]');
  const layoutSel = $<HTMLSelectElement>('[data-mj-layout]');
  const leftEl = $('[data-mj-left]');
  const timerEl = $('[data-mj-timer]');
  const message = $('[data-mj-message]');
  const undoBtn = $<HTMLButtonElement>('[data-mj-undo]');
  const hintBtn = $<HTMLButtonElement>('[data-mj-hint]');
  const shuffleBtn = $<HTMLButtonElement>('[data-mj-shuffle]');

  let layout: Layout = 'pyramid';
  let slots: Slot[] = [];
  let faces: Face[] = [];
  let present: boolean[] = [];
  let history: [number, number][] = [];
  let tiles: HTMLButtonElement[] = [];
  let selected: number | null = null;
  let focusIndex = -1;
  let elapsed = 0;
  let startedAt = 0;
  let running = false;
  let hintTimer = 0;

  /* ---------------- Noms et dessin des tuiles ---------------- */
  function tileName(f: Face): string {
    if (f.suit === 'wind') return str[`wind.${f.rank}`]!;
    if (f.suit === 'dragon') return str[`dragon.${f.rank}`]!;
    if (f.suit === 'flower' || f.suit === 'season') return fmt(f.suit, { n: f.rank });
    return `${str[`suit.${f.suit}`]} ${f.rank}`;
  }

  function drawFace(el: HTMLElement, f: Face) {
    const big = document.createElement('span');
    big.className = 'big';
    const small = document.createElement('span');
    small.className = 'small';
    if (f.suit === 'wind') {
      big.textContent = WIND[f.rank - 1]!;
      small.textContent = str.windLetters![f.rank - 1]!;
    } else if (f.suit === 'dragon') {
      big.textContent = DRAGON[f.rank - 1]!;
      small.textContent = '';
    } else if (f.suit === 'flower') {
      big.textContent = '✿';
      small.textContent = String(f.rank);
    } else if (f.suit === 'season') {
      big.textContent = '☼';
      small.textContent = String(f.rank);
    } else {
      big.textContent = String(f.rank);
      small.textContent = FAMILY[f.suit];
    }
    // Les signes dessinés (萬, 東…) sont du décor CSS : le nom parlé (« Caractères 5 ») est seul dans aria-label.
    big.dataset.t = big.textContent ?? '';
    small.dataset.t = small.textContent ?? '';
    big.textContent = '';
    small.textContent = '';
    el.className = `mj-tile s-${f.suit} r-${f.rank}`;
    el.replaceChildren(big, small);
  }

  /* ---------------- Plateau ---------------- */
  function layoutBoard() {
    if (!slots.length) return;
    const W = Math.max(...slots.map((s) => s.x)) + 2;
    const H = Math.max(...slots.map((s) => s.y)) + 2;
    const Z = Math.max(...slots.map((s) => s.z));
    const width = root.clientWidth;
    // Le plateau tient dans le premier écran : hauteur disponible sous son bord haut (au moins 240 px).
    const top = board.getBoundingClientRect().top + window.scrollY;
    const maxHeight = Math.max(240, window.innerHeight - top - 12);
    // Demi-tuile : la plus grande qui tient en largeur et en hauteur, épaisseur des couches comprise.
    const byWidth = width / (W + Z * 0.24);
    const byHeight = maxHeight / (H * 1.3 + Z * 0.24);
    const u = Math.max(10, Math.min(byWidth, byHeight, 44));
    const d = u * 0.24;
    board.style.setProperty('--u', `${u}px`);
    board.style.setProperty('--d', `${d}px`);
    board.style.setProperty('--zmax', String(Z));
    board.style.width = `${W * u + Z * d + d}px`;
    board.style.height = `${H * u * 1.3 + Z * d + d}px`;
  }

  function render() {
    tiles = slots.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      drawFace(b, faces[i]!);
      b.style.setProperty('--x', String(s.x));
      b.style.setProperty('--y', String(s.y));
      b.style.setProperty('--z', String(s.z));
      b.dataset.i = String(i);
      b.tabIndex = -1;
      return b;
    });
    board.replaceChildren(...tiles);
    layoutBoard();
    refresh();
  }

  /** États des tuiles (libre, bloquée, retirée), ordre de tabulation, compteur. */
  function refresh() {
    const free = new Set(freeIndexes(slots, present));
    tiles.forEach((b, i) => {
      const gone = !present[i];
      b.classList.toggle('is-gone', gone);
      b.classList.toggle('is-blocked', !gone && !free.has(i));
      b.classList.toggle('is-selected', i === selected);
      // Seules les tuiles libres comptent pour un lecteur d'écran ; les autres ne sont pas encore jouables.
      if (gone || !free.has(i)) {
        b.setAttribute('aria-hidden', 'true');
        b.removeAttribute('aria-label');
        b.removeAttribute('aria-pressed');
      } else {
        b.removeAttribute('aria-hidden');
        b.setAttribute('aria-label', tileName(faces[i]!));
        b.setAttribute('aria-pressed', String(i === selected));
      }
      b.tabIndex = -1;
    });
    if (!free.has(focusIndex)) focusIndex = [...free][0] ?? -1;
    if (focusIndex >= 0) tiles[focusIndex]!.tabIndex = 0;
    const left = present.filter(Boolean).length;
    leftEl.textContent = fmt('left', { n: left });
    undoBtn.disabled = history.length === 0;
    hintBtn.disabled = left === 0;
    shuffleBtn.disabled = left === 0;
  }

  function save() {
    const data: Saved = { layout, faces: faces.map(encodeFace), present, history, elapsed: Math.round(currentElapsed()) };
    writeStored(GAME_KEY, JSON.stringify(data));
  }

  /* ---------------- Chrono ---------------- */
  const currentElapsed = () => elapsed + (running ? performance.now() - startedAt : 0);
  function startClock() {
    if (running || document.hidden || !present.some(Boolean)) return;
    running = true;
    startedAt = performance.now();
  }
  function stopClock() {
    if (!running) return;
    elapsed += performance.now() - startedAt;
    running = false;
  }
  setInterval(() => (timerEl.textContent = formatTime(currentElapsed())), 500);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopClock();
      save();
    } else if (history.length) startClock();
  });

  /* ---------------- Jeu ---------------- */
  function clearHint() {
    clearTimeout(hintTimer);
    for (const b of tiles) b.classList.remove('is-hint');
  }

  function say(text: string) {
    message.textContent = text;
  }

  function checkEnd() {
    if (!present.some(Boolean)) {
      stopClock();
      say(fmt('won', { time: formatTime(elapsed) }));
      return;
    }
    if (!findPair(slots, present, faces)) say(str.stuck!);
  }

  function pick(i: number) {
    clearHint();
    if (!present[i]) return;
    if (!isFree(slots, present, i)) {
      say(str.blocked!);
      return;
    }
    focusIndex = i;
    if (selected === null) {
      selected = i;
      refresh();
      announce(fmt('selected', { tile: tileName(faces[i]!) }));
      return;
    }
    if (selected === i) {
      selected = null;
      refresh();
      return;
    }
    if (!matches(faces[selected]!, faces[i]!)) {
      const a = tileName(faces[selected]!);
      selected = i;
      refresh();
      say(fmt('noMatch', { a, b: tileName(faces[i]!) }));
      return;
    }
    present[selected] = false;
    present[i] = false;
    history.push([selected, i]);
    selected = null;
    startClock();
    message.textContent = '';
    refresh();
    // Le focus reste dans le plateau, sur la tuile libre la plus proche.
    if (focusIndex >= 0 && document.activeElement?.closest('.mj-tile')) tiles[focusIndex]!.focus();
    const left = present.filter(Boolean).length;
    announce(fmt('removed', { n: left }));
    checkEnd();
    save();
  }

  board.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.mj-tile');
    if (el) pick(Number(el.dataset.i));
  });

  /** Tuile libre la plus proche dans une direction (déplacement au clavier). */
  function neighbour(from: number, dx: number, dy: number): number | null {
    const a = slots[from]!;
    let best: number | null = null;
    let bestScore = Infinity;
    for (const i of freeIndexes(slots, present)) {
      if (i === from) continue;
      const b = slots[i]!;
      const ex = b.x - a.x;
      const ey = (b.y - a.y) * 1.3;
      const along = ex * dx + ey * dy;
      if (along <= 0) continue;
      const across = Math.abs(ex * dy - ey * dx);
      const score = along + across * 2;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  board.addEventListener('keydown', (e) => {
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[e.key];
    if (d && focusIndex >= 0) {
      e.preventDefault();
      const next = neighbour(focusIndex, d[0], d[1]);
      if (next === null) return;
      tiles[focusIndex]!.tabIndex = -1;
      focusIndex = next;
      tiles[next]!.tabIndex = 0;
      tiles[next]!.focus();
    } else if (e.key === 'Escape' && selected !== null) {
      selected = null;
      refresh();
    }
  });

  undoBtn.addEventListener('click', () => {
    const last = history.pop();
    if (!last) return;
    clearHint();
    present[last[0]] = true;
    present[last[1]] = true;
    selected = null;
    message.textContent = '';
    refresh();
    save();
  });

  hintBtn.addEventListener('click', () => {
    clearHint();
    const pair = findPair(slots, present, faces);
    if (!pair) {
      say(str.stuck!);
      return;
    }
    for (const i of pair) tiles[i]!.classList.add('is-hint');
    say(fmt('hintFound', { a: tileName(faces[pair[0]]!), b: tileName(faces[pair[1]]!) }));
    hintTimer = window.setTimeout(clearHint, 3000);
  });

  shuffleBtn.addEventListener('click', () => {
    clearHint();
    faces = reshuffle(slots, present, faces, Math.random);
    selected = null;
    // L'historique ne s'applique plus aux nouvelles figures.
    history = [];
    tiles.forEach((b, i) => drawFace(b, faces[i]!));
    refresh();
    say(str.shuffled!);
    save();
  });

  function newGame() {
    stopClock();
    clearHint();
    const dealt = newDeal(layout, Math.random);
    slots = dealt.slots;
    faces = dealt.faces;
    present = slots.map(() => true);
    history = [];
    selected = null;
    elapsed = 0;
    focusIndex = -1;
    message.textContent = '';
    render();
    save();
  }

  $('[data-mj-new]').addEventListener('click', newGame);
  layoutSel.addEventListener('change', () => {
    if (!isLayout(layoutSel.value)) return;
    layout = layoutSel.value;
    newGame();
  });

  new ResizeObserver(() => layoutBoard()).observe(root);
  window.addEventListener('resize', layoutBoard);

  /* ---------------- Démarrage ---------------- */
  try {
    const saved = JSON.parse(readStored(GAME_KEY) ?? 'null') as Partial<Saved> | null;
    if (saved && isLayout(saved.layout)) {
      const s = LAYOUT_SLOTS[saved.layout]();
      const f = (saved.faces ?? []).map(decodeFace);
      const p = saved.present ?? [];
      const h = saved.history ?? [];
      if (f.length === s.length && f.every(Boolean) && p.length === s.length && Array.isArray(h)) {
        layout = saved.layout;
        slots = s;
        faces = f as Face[];
        present = p.map((v) => v === true);
        history = h.filter((x): x is [number, number] => Array.isArray(x) && x.length === 2 && x.every((n) => Number.isInteger(n) && n >= 0 && n < s.length));
        elapsed = typeof saved.elapsed === 'number' ? saved.elapsed : 0;
        layoutSel.value = layout;
        render();
        timerEl.textContent = formatTime(elapsed);
        checkEnd();
        return;
      }
    }
  } catch {
    /* partie illisible : nouvelle donne */
  }
  // Grand écran : la Tortue classique ; téléphone : la Pyramide, aux tuiles assez grandes pour le doigt.
  layout = root.clientWidth >= 640 ? 'turtle' : 'pyramid';
  layoutSel.value = layout;
  newGame();
}
