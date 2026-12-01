/**
 * Moteur de mots mêlés : grille carrée de lettres lue ligne par ligne (case i = ligne × taille + colonne).
 * Génération reproductible à partir d'une graine : la même graine redonne la même grille (partie gardée, impression).
 */

export const LEVELS = ['easy', 'medium', 'hard'] as const;
export type Level = (typeof LEVELS)[number];

/** Direction [ligne, colonne]. */
export type Dir = readonly [number, number];

const RIGHT: Dir = [0, 1];
const DOWN: Dir = [1, 0];
const DOWN_RIGHT: Dir = [1, 1];
const UP_RIGHT: Dir = [-1, 1];
export const ALL_DIRS: readonly Dir[] = [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT, [0, -1], [-1, 0], [-1, -1], [1, -1]];

export interface LevelSpec {
  size: number;
  words: number;
  dirs: readonly Dir[];
}

export const LEVEL_SPECS: Record<Level, LevelSpec> = {
  easy: { size: 10, words: 8, dirs: [RIGHT, DOWN] },
  medium: { size: 12, words: 12, dirs: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT] },
  hard: { size: 13, words: 16, dirs: ALL_DIRS },
};

export interface Placement {
  /** Mot tel qu'affiché dans la liste. */
  word: string;
  /** Lettres dans la grille (majuscules sans accents). */
  letters: string;
  /** Cases occupées, de la première à la dernière lettre. */
  cells: number[];
}

export interface Puzzle {
  size: number;
  grid: string[];
  placements: Placement[];
}

/** « Éléphant » → « ELEPHANT », « Œuf » → « OEUF » : majuscules sans accents, sans espaces ni tirets. */
export function fold(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/Œ/g, 'OE')
    .replace(/Æ/g, 'AE')
    .replace(/[^A-Z]/g, '');
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const reverse = (s: string) => [...s].reverse().join('');

/**
 * Tire `count` mots tenant dans la grille. Un mot contenu dans un autre (« rain » et « rainbow »), même à l'envers,
 * est écarté : il serait trouvé deux fois.
 */
export function pickWords(list: readonly string[], count: number, maxLength: number, rand: () => number): string[] {
  const chosen: string[] = [];
  for (const word of shuffle(list, rand)) {
    if (chosen.length === count) break;
    const f = fold(word);
    if (f.length < 3 || f.length > maxLength) continue;
    const clash = chosen.some((other) => {
      const o = fold(other);
      return o.includes(f) || f.includes(o) || o.includes(reverse(f)) || f.includes(reverse(o));
    });
    if (!clash) chosen.push(word);
  }
  return chosen;
}

/** Nombre de fois où `letters` se lit dans la grille, dans les 8 directions (un palindrome compterait double). */
export function countOccurrences(grid: readonly string[], size: number, letters: string): number {
  let n = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== letters[0]) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    for (const [dr, dc] of ALL_DIRS) {
      let k = 1;
      for (; k < letters.length; k++) {
        const rr = r + dr * k;
        const cc = c + dc * k;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size || grid[rr * size + cc] !== letters[k]) break;
      }
      if (k === letters.length) n++;
    }
  }
  return n;
}

function tryPlace(grid: (string | null)[], size: number, letters: string, dirs: readonly Dir[], rand: () => number): number[] | null {
  const starts = shuffle(
    Array.from({ length: size * size }, (_, i) => i),
    rand,
  );
  for (const start of starts) {
    for (const [dr, dc] of shuffle(dirs, rand)) {
      const r = Math.floor(start / size);
      const c = start % size;
      const endR = r + dr * (letters.length - 1);
      const endC = c + dc * (letters.length - 1);
      if (endR < 0 || endC < 0 || endR >= size || endC >= size) continue;
      const cells = Array.from({ length: letters.length }, (_, k) => (r + dr * k) * size + c + dc * k);
      if (cells.every((cell, k) => grid[cell] === null || grid[cell] === letters[k])) return cells;
    }
  }
  return null;
}

/**
 * Grille contenant chaque mot exactement une fois. Les mots qui ne trouvent pas de place (très rare) sont laissés de côté.
 */
export function generate(words: readonly string[], level: Level, fillLetters: string, rand: () => number): Puzzle {
  const { size, dirs } = LEVEL_SPECS[level];
  const ordered = [...words].sort((a, b) => fold(b).length - fold(a).length);
  let best: Puzzle | null = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    const grid: (string | null)[] = new Array(size * size).fill(null);
    const placements: Placement[] = [];
    for (const word of ordered) {
      const letters = fold(word);
      const cells = tryPlace(grid, size, letters, dirs, rand);
      if (!cells) continue;
      cells.forEach((cell, k) => (grid[cell] = letters[k]!));
      placements.push({ word, letters, cells });
    }
    // Remplissage : on recommence le tirage si un mot se retrouve écrit une seconde fois par hasard.
    for (let fill = 0; fill < 20; fill++) {
      const full = grid.map((l) => l ?? fillLetters[Math.floor(rand() * fillLetters.length)]!);
      if (placements.every((p) => countOccurrences(full, size, p.letters) === 1)) {
        const puzzle = { size, grid: full, placements };
        if (placements.length === words.length) return puzzle;
        if (!best || placements.length > best.placements.length) best = puzzle;
        break;
      }
    }
  }
  if (best) return best;
  throw new Error('grid');
}

/**
 * Cases d'une sélection de `from` vers le point visé `to`, calée sur la plus proche des 8 directions
 * et coupée au bord de la grille. Une seule case si `to` = `from`.
 */
export function lineCells(size: number, from: number, to: number): number[] {
  const r0 = Math.floor(from / size);
  const c0 = from % size;
  const dr = Math.floor(to / size) - r0;
  const dc = (to % size) - c0;
  if (dr === 0 && dc === 0) return [from];
  let sr = Math.sign(dr);
  let sc = Math.sign(dc);
  let length: number;
  // Moins de la moitié d'écart sur un axe : ligne droite sur l'autre ; sinon diagonale.
  if (Math.abs(dr) * 2 < Math.abs(dc)) {
    sr = 0;
    length = Math.abs(dc);
  } else if (Math.abs(dc) * 2 < Math.abs(dr)) {
    sc = 0;
    length = Math.abs(dr);
  } else {
    length = Math.round((Math.abs(dr) + Math.abs(dc)) / 2);
  }
  const cells = [from];
  for (let k = 1; k <= length; k++) {
    const r = r0 + sr * k;
    const c = c0 + sc * k;
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    cells.push(r * size + c);
  }
  return cells;
}

/** Index du mot correspondant à la sélection (dans un sens ou dans l'autre), ou -1. */
export function matchPlacement(placements: readonly Placement[], cells: readonly number[], found: ReadonlySet<number>): number {
  return placements.findIndex((p, i) => {
    if (found.has(i) || p.cells.length !== cells.length) return false;
    const same = p.cells.every((c, k) => c === cells[k]);
    const reversed = p.cells.every((c, k) => c === cells[cells.length - 1 - k]);
    return same || reversed;
  });
}

export function isLevel(v: unknown): v is Level {
  return typeof v === 'string' && (LEVELS as readonly string[]).includes(v);
}
