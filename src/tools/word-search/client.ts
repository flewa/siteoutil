import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { formatTime } from '~/lib/format-time';
import { seeded } from '~/lib/random';
import { LEVEL_SPECS, generate, isLevel, lineCells, matchPlacement, pickWords, type Level, type Puzzle } from './logic';
import { FILL_LETTERS, THEMES, type Theme } from './words';

const SETTINGS_KEY = 'word-search:settings';
const GAME_KEY = 'word-search:game';
const HUES = 6;

interface Game {
  locale: string;
  theme: Theme;
  level: Level;
  seed: number;
  found: number[];
  elapsed: number;
}

const isTheme = (v: unknown): v is Theme => typeof v === 'string' && (THEMES as readonly string[]).includes(v);

function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

export function initWordSearch(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const lists = JSON.parse(root.dataset.words ?? '{}') as Record<Theme, string[]>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const themeSel = $<HTMLSelectElement>('[data-ws-theme]');
  const levelSel = $<HTMLSelectElement>('[data-ws-level]');
  const gridEl = $('[data-ws-grid]');
  const wordsEl = $('[data-ws-words]');
  const progressEl = $('[data-ws-progress]');
  const timerEl = $('[data-ws-timer]');
  const messageEl = $('[data-ws-message]');
  const answersBox = $<HTMLInputElement>('[data-ws-answers]');
  const largeBox = $<HTMLInputElement>('[data-ws-large]');

  /* ---------------- Réglages ---------------- */
  // En décembre, on commence par Noël.
  let theme: Theme = new Date().getMonth() === 11 ? 'christmas' : 'animals';
  let level: Level = 'medium';
  try {
    const saved = JSON.parse(readStored(SETTINGS_KEY) ?? 'null') as Record<string, unknown> | null;
    if (isTheme(saved?.theme)) theme = saved.theme;
    if (isLevel(saved?.level)) level = saved.level;
    answersBox.checked = saved?.answers === true;
    largeBox.checked = saved?.large === true;
  } catch {
    /* réglages illisibles : valeurs par défaut */
  }
  const saveSettings = () =>
    writeStored(SETTINGS_KEY, JSON.stringify({ theme, level, answers: answersBox.checked, large: largeBox.checked }));

  /* ---------------- Partie ---------------- */
  let game: Game;
  let puzzle: Puzzle;
  let found = new Set<number>();
  let cells: HTMLElement[] = [];
  let focusIndex = 0;
  let startedAt = 0;
  let running = false;

  function build(seed: number): Puzzle {
    const rand = seeded(seed);
    const spec = LEVEL_SPECS[level];
    return generate(pickWords(lists[theme], spec.words, spec.size, rand), level, FILL_LETTERS[locale === 'fr' ? 'fr' : 'en'], rand);
  }

  const elapsed = () => game.elapsed + (running ? performance.now() - startedAt : 0);
  const done = () => found.size === puzzle.placements.length;

  function saveGame() {
    writeStored(GAME_KEY, JSON.stringify({ ...game, found: [...found], elapsed: Math.round(elapsed()) }));
  }

  function startClock() {
    if (running || done() || document.hidden) return;
    running = true;
    startedAt = performance.now();
  }

  function stopClock() {
    if (!running) return;
    game.elapsed += performance.now() - startedAt;
    running = false;
  }

  function newGame(seed = newSeed()) {
    stopClock();
    game = { locale, theme, level, seed, found: [], elapsed: 0 };
    load();
    saveGame();
    startClock();
  }

  function load() {
    // Une sélection commencée sur l'ancienne grille n'a plus de sens.
    pending = null;
    drag = null;
    puzzle = build(game.seed);
    found = new Set(game.found.filter((i) => i < puzzle.placements.length));
    renderGrid();
    renderWords();
    renderProgress();
    messageEl.textContent = done() ? fmt('done', { total: puzzle.placements.length, time: formatTime(game.elapsed) }) : '';
  }

  /* ---------------- Affichage ---------------- */
  function renderGrid() {
    const { size, grid } = puzzle;
    gridEl.style.setProperty('--size', String(size));
    const rows: HTMLElement[] = [];
    cells = [];
    for (let r = 0; r < size; r++) {
      const row = document.createElement('div');
      row.setAttribute('role', 'row');
      for (let c = 0; c < size; c++) {
        const i = r * size + c;
        const cell = document.createElement('div');
        cell.setAttribute('role', 'gridcell');
        cell.tabIndex = -1;
        cell.dataset.i = String(i);
        cell.textContent = grid[i]!;
        row.append(cell);
        cells.push(cell);
      }
      rows.push(row);
    }
    gridEl.replaceChildren(...rows);
    focusIndex = Math.min(focusIndex, cells.length - 1);
    cells[focusIndex]!.tabIndex = 0;
    gridEl.setAttribute('aria-busy', 'false');
    paintFound();
  }

  function paintFound() {
    const hueOf = new Map<number, number>();
    for (const i of found) for (const c of puzzle.placements[i]!.cells) hueOf.set(c, i % HUES);
    cells.forEach((cell, i) => {
      const hue = hueOf.get(i);
      cell.classList.toggle('is-found', hue !== undefined);
      if (hue === undefined) delete cell.dataset.hue;
      else cell.dataset.hue = String(hue);
      const r = Math.floor(i / puzzle.size) + 1;
      const c = (i % puzzle.size) + 1;
      const label = fmt('cell', { r, c, letter: puzzle.grid[i]! });
      cell.setAttribute('aria-label', hue === undefined ? label : `${label}, ${str.cellFound}`);
    });
  }

  function sortedWords() {
    return puzzle.placements
      .map((p, i) => ({ word: p.word, i }))
      .sort((a, b) => a.word.localeCompare(b.word, locale));
  }

  function renderWords() {
    wordsEl.replaceChildren(
      ...sortedWords().map(({ word, i }) => {
        const li = document.createElement('li');
        li.dataset.i = String(i);
        li.textContent = word;
        if (found.has(i)) {
          li.classList.add('is-found');
          const sr = document.createElement('span');
          sr.className = 'visually-hidden';
          sr.textContent = `, ${str.wordFound}`;
          li.append(sr);
        }
        return li;
      }),
    );
  }

  function renderProgress() {
    progressEl.textContent = fmt('progress', { found: found.size, total: puzzle.placements.length });
  }

  function tick() {
    timerEl.textContent = formatTime(elapsed());
  }
  setInterval(tick, 500);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopClock();
      saveGame();
    } else startClock();
  });
  window.addEventListener('pagehide', saveGame);

  /* ---------------- Sélection ---------------- */
  /** Première lettre choisie au toucher ou au clavier, en attente de la dernière. */
  let pending: number | null = null;
  let drag: { start: number; end: number; moved: boolean; pointerId: number } | null = null;

  function showSelection(list: readonly number[]) {
    const set = new Set(list);
    cells.forEach((cell, i) => cell.classList.toggle('is-selecting', set.has(i)));
  }

  function setPending(i: number | null) {
    if (pending !== null) cells[pending]?.removeAttribute('aria-selected');
    pending = i;
    if (i !== null) cells[i]!.setAttribute('aria-selected', 'true');
  }

  function submit(from: number, to: number) {
    const line = lineCells(puzzle.size, from, to);
    setPending(null);
    showSelection([]);
    if (line.length < 2 || done()) return;
    const index = matchPlacement(puzzle.placements, line, found);
    if (index === -1) {
      for (const c of line) cells[c]!.classList.add('is-wrong');
      setTimeout(() => line.forEach((c) => cells[c]?.classList.remove('is-wrong')), 350);
      announce(str.notWord!);
      return;
    }
    found.add(index);
    startClock();
    paintFound();
    renderWords();
    renderProgress();
    const total = puzzle.placements.length;
    if (done()) {
      stopClock();
      const message = fmt('done', { total, time: formatTime(game.elapsed) });
      messageEl.textContent = message;
      announce(message);
    } else {
      announce(fmt('foundWord', { word: puzzle.placements[index]!.word, found: found.size, total }));
    }
    saveGame();
  }

  function cellAt(clientX: number, clientY: number): number {
    const r = gridEl.getBoundingClientRect();
    const size = puzzle.size;
    const c = Math.min(size - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * size)));
    const row = Math.min(size - 1, Math.max(0, Math.floor(((clientY - r.top) / r.height) * size)));
    return row * size + c;
  }

  function moveFocus(i: number) {
    cells[focusIndex]!.tabIndex = -1;
    focusIndex = i;
    const cell = cells[i]!;
    cell.tabIndex = 0;
    cell.focus();
    if (pending !== null) showSelection(lineCells(puzzle.size, pending, i));
  }

  gridEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const i = cellAt(e.clientX, e.clientY);
    try {
      gridEl.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    drag = { start: i, end: i, moved: false, pointerId: e.pointerId };
    moveFocus(i);
    showSelection(lineCells(puzzle.size, pending ?? i, i));
  });

  gridEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i === drag.end) return;
    drag.end = i;
    drag.moved = true;
    if (pending !== null && pending !== drag.start) setPending(null);
    showSelection(lineCells(puzzle.size, drag.start, i));
  });

  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { start, end, moved } = drag;
    drag = null;
    if (moved && end !== start) {
      submit(start, end);
      return;
    }
    // Simple toucher : première lettre, dernière lettre, ou annulation. Grille finie : plus rien à marquer.
    if (done()) return;
    if (pending === null) {
      setPending(start);
      showSelection([start]);
      announce(fmt('start', { letter: puzzle.grid[start]! }));
    } else if (pending === start) {
      setPending(null);
      showSelection([]);
      announce(str.cancelled!);
    } else {
      submit(pending, start);
    }
  };
  gridEl.addEventListener('pointerup', endDrag);
  gridEl.addEventListener('pointercancel', (e) => {
    if (drag?.pointerId === e.pointerId) drag = null;
    showSelection(pending === null ? [] : [pending]);
  });

  gridEl.addEventListener('keydown', (e) => {
    const size = puzzle.size;
    const r = Math.floor(focusIndex / size);
    const c = focusIndex % size;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft': next = c > 0 ? focusIndex - 1 : null; break;
      case 'ArrowRight': next = c < size - 1 ? focusIndex + 1 : null; break;
      case 'ArrowUp': next = r > 0 ? focusIndex - size : null; break;
      case 'ArrowDown': next = r < size - 1 ? focusIndex + size : null; break;
      case 'Home': next = r * size; break;
      case 'End': next = r * size + size - 1; break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (e.repeat || done()) return;
        if (pending === null) {
          setPending(focusIndex);
          showSelection([focusIndex]);
          announce(fmt('start', { letter: puzzle.grid[focusIndex]! }));
        } else if (pending === focusIndex) {
          setPending(null);
          showSelection([]);
          announce(str.cancelled!);
        } else {
          submit(pending, focusIndex);
        }
        return;
      case 'Escape':
        if (pending === null) return;
        e.preventDefault();
        setPending(null);
        showSelection([]);
        announce(str.cancelled!);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (next !== null) moveFocus(next);
  });

  /* ---------------- Commandes ---------------- */
  themeSel.addEventListener('change', () => {
    if (!isTheme(themeSel.value)) return;
    theme = themeSel.value;
    saveSettings();
    newGame();
  });
  levelSel.addEventListener('change', () => {
    if (!isLevel(levelSel.value)) return;
    level = levelSel.value;
    saveSettings();
    newGame();
  });
  $('[data-ws-new]').addEventListener('click', () => newGame());
  answersBox.addEventListener('change', saveSettings);
  largeBox.addEventListener('change', saveSettings);

  /* ---------------- Impression ---------------- */
  function buildPrint() {
    document.getElementById('ws-print')?.remove();
    const sheet = document.createElement('div');
    sheet.id = 'ws-print';
    sheet.lang = locale;
    sheet.classList.toggle('is-large', largeBox.checked);
    const title = `${fmt('printTitle', { theme: str[`theme.${theme}`]! })} (${str[`level.${level}`]})`;
    const answerCells = new Set(puzzle.placements.flatMap((p) => p.cells));

    const page = (heading: string, answers: boolean) => {
      const section = document.createElement('section');
      section.className = 'ws-page';
      const h = document.createElement('h1');
      h.textContent = heading;
      const table = document.createElement('table');
      for (let r = 0; r < puzzle.size; r++) {
        const tr = table.insertRow();
        for (let c = 0; c < puzzle.size; c++) {
          const i = r * puzzle.size + c;
          const td = tr.insertCell();
          td.textContent = puzzle.grid[i]!;
          if (answers) td.className = answerCells.has(i) ? 'is-answer' : 'is-other';
        }
      }
      section.append(h, table);
      if (!answers) {
        const ul = document.createElement('ul');
        for (const { word } of sortedWords()) {
          const li = document.createElement('li');
          li.textContent = word;
          ul.append(li);
        }
        section.append(ul);
      }
      return section;
    };

    sheet.append(page(title, false));
    if (answersBox.checked) sheet.append(page(`${title} – ${str.answersTitle}`, true));
    document.body.append(sheet);
  }

  // Le bouton comme Ctrl + P impriment la grille seule.
  window.addEventListener('beforeprint', buildPrint);
  $('[data-ws-print]').addEventListener('click', () => {
    buildPrint();
    window.print();
  });

  /* ---------------- Démarrage ---------------- */
  let restored = false;
  try {
    const saved = JSON.parse(readStored(GAME_KEY) ?? 'null') as Partial<Game> | null;
    if (
      saved &&
      saved.locale === locale &&
      isTheme(saved.theme) &&
      isLevel(saved.level) &&
      typeof saved.seed === 'number' &&
      Array.isArray(saved.found) &&
      typeof saved.elapsed === 'number'
    ) {
      theme = saved.theme;
      level = saved.level;
      game = { locale, theme, level, seed: saved.seed, found: saved.found.filter((n): n is number => Number.isInteger(n)), elapsed: Math.max(0, saved.elapsed) };
      load();
      restored = true;
      startClock();
    }
  } catch {
    /* partie illisible : nouvelle grille */
  }
  themeSel.value = theme;
  levelSel.value = level;
  if (!restored) newGame();
  tick();
}
