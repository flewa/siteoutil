import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import {
  DAILY_LEVEL,
  PEERS,
  box,
  clearPeerNotes,
  col,
  conflicts,
  decode,
  digitCounts,
  encode,
  formatTime,
  generate,
  hashSeed,
  hasNote,
  isMode,
  isSolved,
  localDay,
  row,
  seeded,
  toggleNote,
  type Grid,
  type Mode,
} from './logic';

const GAME_KEY = (m: Mode) => `sudoku:game:${m}`;
const MODE_KEY = 'sudoku:mode';
const BEST_KEY = 'sudoku:best';

interface Game {
  puzzle: Grid;
  solution: Grid;
  values: Grid;
  notes: number[];
  elapsed: number;
  hints: number;
  solved: boolean;
  /** Jour de la grille du jour (AAAA-MM-JJ). */
  day?: string;
}

interface Step {
  i: number;
  value: number;
  notes: number[];
}

export function initSudoku(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const board = $('[data-sdk-board]');
  const cells = [...root.querySelectorAll<HTMLElement>('.sdk__cell')];
  const modeSelect = $<HTMLSelectElement>('[data-sdk-mode]');
  const titleEl = $('[data-sdk-title]');
  const timerEl = $('[data-sdk-timer]');
  const newBtn = $<HTMLButtonElement>('[data-sdk-new]');
  const confirmBox = $('[data-sdk-confirm]');
  const notesBtn = $<HTMLButtonElement>('[data-sdk-notes]');
  const message = $('[data-sdk-message]');
  const digitBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-sdk-digit]')];

  let mode: Mode = 'medium';
  let game!: Game;
  let selected = 0;
  let notesMode = false;
  let undoStack: Step[] = [];
  let runningSince: number | null = null;
  let tick = 0;

  const setText = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  /* ---------------- Parties ---------------- */
  function today() {
    return localDay(new Date());
  }

  function freshGame(m: Mode): Game {
    const day = today();
    const level = m === 'daily' ? DAILY_LEVEL : m;
    // Grille du jour : graine tirée de la date, identique pour tous ce jour-là. Sinon : vrai hasard.
    const rand = m === 'daily' ? seeded(hashSeed(`sudoku-${day}`)) : seeded(crypto.getRandomValues(new Uint32Array(1))[0]!);
    const { puzzle, solution } = generate(level, rand);
    return {
      puzzle,
      solution,
      values: [...puzzle],
      notes: new Array(81).fill(0),
      elapsed: 0,
      hints: 0,
      solved: false,
      ...(m === 'daily' ? { day } : {}),
    };
  }

  function loadGame(m: Mode): Game | null {
    try {
      const data = JSON.parse(readStored(GAME_KEY(m)) ?? 'null') as Record<string, unknown> | null;
      if (!data) return null;
      const puzzle = decode(data.p);
      const solution = decode(data.s);
      const values = decode(data.v);
      const notes = typeof data.n === 'string' ? data.n.split(',').map(Number) : null;
      if (!puzzle || !solution || !values || !notes || notes.length !== 81 || notes.some((n) => !Number.isInteger(n) || n < 0 || n > 1023)) return null;
      // Une valeur donnée au départ ne peut pas avoir changé.
      if (puzzle.some((v, i) => v && values[i] !== v)) return null;
      if (m === 'daily' && data.d !== today()) return null;
      return {
        puzzle,
        solution,
        values,
        notes,
        elapsed: typeof data.e === 'number' && data.e >= 0 ? data.e : 0,
        hints: typeof data.h === 'number' && data.h >= 0 ? data.h : 0,
        solved: data.x === true,
        ...(m === 'daily' ? { day: today() } : {}),
      };
    } catch {
      return null;
    }
  }

  function saveGame() {
    writeStored(
      GAME_KEY(mode),
      JSON.stringify({
        p: encode(game.puzzle),
        s: encode(game.solution),
        v: encode(game.values),
        n: game.notes.join(','),
        e: currentElapsed(),
        h: game.hints,
        x: game.solved,
        d: game.day,
      }),
    );
  }

  function startMode(m: Mode, forceNew = false) {
    pauseTimer();
    if (game) saveGame();
    mode = m;
    writeStored(MODE_KEY, m);
    modeSelect.value = m;
    board.setAttribute('aria-busy', 'true');
    game = (!forceNew && loadGame(m)) || freshGame(m);
    board.setAttribute('aria-busy', 'false');
    undoStack = [];
    confirmBox.hidden = true;
    newBtn.hidden = m === 'daily';
    // Le niveau est déjà dans la liste ; pour la grille du jour, on précise la date.
    setText(
      titleEl,
      m === 'daily' ? fmt('dailyTitle', { date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date()) }) : '',
    );
    selected = game.puzzle.findIndex((v) => !v);
    if (selected < 0) selected = 0;
    setText(message, game.solved ? solvedText(false) : '');
    render();
    saveGame();
    resumeTimer();
  }

  /* ---------------- Chrono ---------------- */
  function currentElapsed() {
    return game.elapsed + (runningSince === null ? 0 : performance.now() - runningSince);
  }

  function resumeTimer() {
    if (game.solved || document.hidden || runningSince !== null) return;
    runningSince = performance.now();
    clearInterval(tick);
    tick = window.setInterval(renderTimer, 500);
    renderTimer();
  }

  function pauseTimer() {
    if (runningSince !== null && game) game.elapsed = currentElapsed();
    runningSince = null;
    clearInterval(tick);
    if (game) renderTimer();
  }

  function renderTimer() {
    setText(timerEl, formatTime(currentElapsed()));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseTimer();
      saveGame();
    } else {
      resumeTimer();
    }
  });
  window.addEventListener('pagehide', () => {
    pauseTimer();
    saveGame();
  });

  /* ---------------- Affichage ---------------- */
  function cellLabel(i: number, conflict: boolean) {
    const head = fmt('cell', { r: row(i) + 1, c: col(i) + 1 });
    const v = game.values[i]!;
    let body: string;
    if (game.puzzle[i]) body = fmt('cellGiven', { v });
    else if (v) body = fmt('cellValue', { v });
    else if (game.notes[i]) body = fmt('cellNotes', { list: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => hasNote(game.notes[i]!, d)).join(' ') });
    else body = str.cellEmpty!;
    return conflict ? `${head}, ${body}, ${str.cellConflict}` : `${head}, ${body}`;
  }

  function render() {
    const bad = conflicts(game.values);
    const selValue = game.values[selected]!;
    cells.forEach((el, i) => {
      const v = game.values[i]!;
      const peer = row(i) === row(selected) || col(i) === col(selected) || box(i) === box(selected);
      el.classList.toggle('is-given', game.puzzle[i] !== 0);
      el.classList.toggle('is-conflict', bad.has(i));
      el.classList.toggle('is-selected', i === selected);
      el.classList.toggle('is-peer', peer && i !== selected);
      el.classList.toggle('is-same', v !== 0 && v === selValue && i !== selected);
      el.tabIndex = i === selected ? 0 : -1;
      el.setAttribute('aria-selected', String(i === selected));
      if (game.puzzle[i]) el.setAttribute('aria-readonly', 'true');
      else el.removeAttribute('aria-readonly');
      el.setAttribute('aria-label', cellLabel(i, bad.has(i)));

      // Contenu reconstruit seulement s'il a changé (valeur ou masque de notes).
      const key = v ? `v${v}` : game.notes[i] ? `n${game.notes[i]}` : '';
      if (el.dataset.shown === key) return;
      el.dataset.shown = key;
      if (v) {
        el.textContent = String(v);
      } else if (game.notes[i]) {
        const notes = document.createElement('span');
        notes.className = 'notes';
        notes.setAttribute('aria-hidden', 'true');
        for (let d = 1; d <= 9; d++) {
          const n = document.createElement('span');
          n.textContent = hasNote(game.notes[i]!, d) ? String(d) : '';
          notes.append(n);
        }
        el.replaceChildren(notes);
      } else {
        el.replaceChildren();
      }
    });
    const counts = digitCounts(game.values);
    digitBtns.forEach((b) => {
      const d = Number(b.dataset.sdkDigit);
      const done = counts[d]! >= 9;
      b.classList.toggle('is-done', done);
      b.setAttribute('aria-label', fmt(done ? 'digitDone' : 'digit', { d }));
    });
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    if (game.solved) root.dataset.solved = '';
    else delete root.dataset.solved;
    renderTimer();
  }

  function select(i: number, focus: boolean) {
    selected = Math.max(0, Math.min(80, i));
    render();
    if (focus) cells[selected]!.focus();
  }

  /* ---------------- Coups ---------------- */
  function push(i: number) {
    undoStack.push({ i, value: game.values[i]!, notes: [...game.notes] });
    if (undoStack.length > 500) undoStack.shift();
  }

  function place(d: number) {
    const i = selected;
    if (game.solved || game.puzzle[i]) return;
    if (notesMode) {
      if (game.values[i]) return;
      push(i);
      game.notes[i] = toggleNote(game.notes[i]!, d);
      afterMove();
      return;
    }
    push(i);
    // Le même chiffre une deuxième fois efface la case.
    const next = game.values[i] === d ? 0 : d;
    game.values[i] = next;
    game.notes[i] = 0;
    if (next) {
      game.notes = clearPeerNotes(game.notes, i, next);
      if (PEERS[i]!.some((p) => game.values[p] === next)) announce(fmt('announceConflict', { v: next }));
      else if (digitCounts(game.values)[next] === 9) announce(fmt('announceDigitDone', { v: next }));
    }
    afterMove();
  }

  function erase() {
    const i = selected;
    if (game.solved || game.puzzle[i] || (!game.values[i] && !game.notes[i])) return;
    push(i);
    game.values[i] = 0;
    game.notes[i] = 0;
    afterMove();
  }

  function undo() {
    const step = undoStack.pop();
    if (!step || game.solved) return;
    game.values[step.i] = step.value;
    game.notes = step.notes;
    selected = step.i;
    afterMove();
  }

  function hint() {
    if (game.solved) return;
    const wrong = (i: number) => !game.puzzle[i] && game.values[i] !== game.solution[i];
    const i = wrong(selected) ? selected : game.values.findIndex((_, k) => wrong(k));
    if (i < 0) return;
    push(i);
    const v = game.solution[i]!;
    game.values[i] = v;
    game.notes[i] = 0;
    game.notes = clearPeerNotes(game.notes, i, v);
    game.hints += 1;
    selected = i;
    announce(fmt('announceHint', { v, r: row(i) + 1, c: col(i) + 1 }));
    afterMove();
  }

  function afterMove() {
    if (isSolved(game.values, game.solution)) {
      game.solved = true;
      pauseTimer();
      setText(message, solvedText(true));
      announce(message.textContent ?? '');
    } else if (game.values.every(Boolean)) {
      setText(message, str.fullWrong!);
    } else {
      setText(message, '');
    }
    render();
    saveGame();
  }

  function solvedText(record: boolean): string {
    const time = formatTime(game.elapsed);
    const head =
      game.hints === 0 ? fmt('solved', { time }) : game.hints === 1 ? fmt('solvedHints.one', { time }) : fmt('solvedHints', { time, n: game.hints });
    if (!record) return head;
    let bests: Record<string, number> = {};
    try {
      const data = JSON.parse(readStored(BEST_KEY) ?? '{}') as unknown;
      if (data && typeof data === 'object' && !Array.isArray(data)) bests = data as Record<string, number>;
    } catch {
      /* ignoré */
    }
    const previous = typeof bests[mode] === 'number' && bests[mode]! > 0 ? bests[mode]! : undefined;
    // Un indice aide trop pour qu'un temps avec indices devienne un record.
    if (game.hints > 0) return previous ? `${head} ${fmt('bestKept', { time: formatTime(previous) })}` : head;
    if (previous === undefined || game.elapsed < previous) {
      bests[mode] = game.elapsed;
      writeStored(BEST_KEY, JSON.stringify(bests));
      return `${head} ${previous === undefined ? str.bestFirst : str.bestNew}`;
    }
    return `${head} ${fmt('bestKept', { time: formatTime(previous) })}`;
  }

  /* ---------------- Entrées ---------------- */
  cells.forEach((el, i) => el.addEventListener('click', () => select(i, true)));

  board.addEventListener('keydown', (e) => {
    const k = e.key;
    // Chiffre lu sur la touche physique : sur un clavier AZERTY, « 1 » sans Maj donne « & ».
    const fromCode = /^(?:Digit|Numpad)([0-9])$/.exec(e.code)?.[1];
    const digit = /^[0-9]$/.test(k) ? Number(k) : fromCode !== undefined ? Number(fromCode) : null;
    let handled = true;
    if (k === 'ArrowUp') select(selected - 9 < 0 ? selected : selected - 9, true);
    else if (k === 'ArrowDown') select(selected + 9 > 80 ? selected : selected + 9, true);
    else if (k === 'ArrowLeft') select(col(selected) === 0 ? selected : selected - 1, true);
    else if (k === 'ArrowRight') select(col(selected) === 8 ? selected : selected + 1, true);
    else if (k === 'Home') select(row(selected) * 9, true);
    else if (k === 'End') select(row(selected) * 9 + 8, true);
    else if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z' || e.code === 'KeyZ')) undo();
    else if (e.ctrlKey || e.metaKey || e.altKey) handled = false;
    else if (digit !== null && digit >= 1) place(digit);
    else if (k === 'Backspace' || k === 'Delete' || digit === 0) erase();
    else if (k === 'n' || k === 'N' || e.code === 'KeyN') toggleNotes();
    else handled = false;
    if (handled) e.preventDefault();
  });

  function toggleNotes() {
    notesMode = !notesMode;
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    announce(notesMode ? str.announceNotes! : str.announceNotesOff!);
  }

  digitBtns.forEach((b) => b.addEventListener('click', () => place(Number(b.dataset.sdkDigit))));
  $('[data-sdk-erase]').addEventListener('click', erase);
  notesBtn.addEventListener('click', toggleNotes);
  $('[data-sdk-undo]').addEventListener('click', undo);
  $('[data-sdk-hint]').addEventListener('click', hint);

  modeSelect.addEventListener('change', () => {
    if (isMode(modeSelect.value)) startMode(modeSelect.value);
  });

  newBtn.addEventListener('click', () => {
    const started = game.values.some((v, i) => !game.puzzle[i] && v) || game.notes.some(Boolean);
    if (started && !game.solved) {
      confirmBox.hidden = false;
      $<HTMLButtonElement>('[data-sdk-confirm-no]').focus();
      return;
    }
    startMode(mode, true);
  });
  $('[data-sdk-confirm-yes]').addEventListener('click', () => {
    startMode(mode, true);
    cells[selected]!.focus();
  });
  $('[data-sdk-confirm-no]').addEventListener('click', () => {
    confirmBox.hidden = true;
    newBtn.focus();
  });

  /* ---------------- Démarrage ---------------- */
  const stored = readStored(MODE_KEY);
  startMode(isMode(stored) ? stored : 'medium');
}
