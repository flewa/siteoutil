/**
 * Moteur de sudoku : grilles de 81 cases (0 = vide), lues ligne par ligne.
 * Résolution par masques de bits, génération reproductible à partir d'une graine (grille du jour identique pour tous).
 */
export type Grid = number[];

export const LEVELS = ['easy', 'medium', 'hard', 'expert'] as const;
export type Level = (typeof LEVELS)[number];
export type Mode = Level | 'daily';
export const MODES: readonly Mode[] = [...LEVELS, 'daily'];
/** Niveau de la grille du jour. */
export const DAILY_LEVEL: Level = 'medium';

export function isMode(v: unknown): v is Mode {
  return MODES.includes(v as Mode);
}

export const row = (i: number) => Math.floor(i / 9);
export const col = (i: number) => i % 9;
export const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);

/** Les 20 cases qui « voient » chaque case (même ligne, colonne ou carré). */
export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = [];
  for (let j = 0; j < 81; j++) if (j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))) out.push(j);
  return out;
});

/** Les 27 unités (9 lignes, 9 colonnes, 9 carrés). */
export const UNITS: readonly (readonly number[])[] = [
  ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, r) => r * 9 + c)),
  ...Array.from({ length: 9 }, (_, b) =>
    Array.from({ length: 9 }, (_, k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)),
  ),
];

const ALL = 0b1111111110; // bits 1 à 9
const bit = (d: number) => 1 << d;
const popcount = (m: number) => {
  let n = 0;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
};

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Graine d'une chaîne (FNV-1a). */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Date locale « AAAA-MM-JJ » : chacun a la grille de son jour, la même pour tout le monde ce jour-là. */
export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function shuffled<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Candidats possibles d'une case vide (masque de bits). */
function candidates(g: Grid, i: number): number {
  let used = 0;
  for (const p of PEERS[i]!) used |= bit(g[p]!);
  return ALL & ~used;
}

/**
 * Compte les solutions, jusqu'à `limit` (2 suffit pour savoir si elle est unique).
 * Backtracking en partant de la case qui a le moins de candidats.
 */
export function countSolutions(grid: Grid, limit = 2, out?: Grid): number {
  const g = [...grid];
  let found = 0;
  const step = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = candidates(g, i);
      const n = popcount(m);
      if (n === 0) return false;
      if (n < bestCount) {
        best = i;
        bestMask = m;
        bestCount = n;
        if (n === 1) break;
      }
    }
    if (best === -1) {
      found++;
      if (out && found === 1) out.splice(0, 81, ...g);
      return found >= limit;
    }
    for (let d = 1; d <= 9; d++) {
      if (!(bestMask & bit(d))) continue;
      g[best] = d;
      if (step()) return true;
    }
    g[best] = 0;
    return false;
  };
  step();
  return found;
}

export function solve(grid: Grid): Grid | null {
  const out: Grid = [];
  return countSolutions(grid, 1, out) === 1 ? out : null;
}

/** Grille complète au hasard. */
export function fullGrid(rand: () => number): Grid {
  const g: Grid = new Array(81).fill(0);
  const fill = (i: number): boolean => {
    if (i === 81) return true;
    for (const d of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], rand)) {
      if (candidates(g, i) & bit(d)) {
        g[i] = d;
        if (fill(i + 1)) return true;
      }
    }
    g[i] = 0;
    return false;
  };
  fill(0);
  return g;
}

/**
 * Résolution « humaine » par singletons (une case n'a qu'un candidat, ou un chiffre n'a qu'une place dans une unité).
 * Renvoie true si ces deux techniques suffisent à finir la grille.
 */
export function solvableWithSingles(grid: Grid): boolean {
  const g = [...grid];
  for (;;) {
    let progress = false;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = candidates(g, i);
      if (m === 0) return false;
      if (popcount(m) === 1) {
        g[i] = Math.log2(m);
        progress = true;
      }
    }
    for (const unit of UNITS) {
      for (let d = 1; d <= 9; d++) {
        let spot = -1;
        let count = 0;
        for (const i of unit) {
          if (g[i] === d) {
            count = -1;
            break;
          }
          if (!g[i] && candidates(g, i) & bit(d)) {
            spot = i;
            count++;
          }
        }
        if (count === 1) {
          g[spot] = d;
          progress = true;
        }
      }
    }
    if (g.every(Boolean)) return true;
    if (!progress) return false;
  }
}

/** Nombre de chiffres de départ visé par niveau, et exigence sur la technique. */
const TARGET: Record<Level, { givens: number; singles: boolean | null }> = {
  easy: { givens: 40, singles: true },
  medium: { givens: 32, singles: true },
  hard: { givens: 27, singles: false },
  expert: { givens: 22, singles: false },
};

export interface Puzzle {
  puzzle: Grid;
  solution: Grid;
}

/**
 * Grille à solution unique. On retire les chiffres un à un (ordre aléatoire) tant que la solution reste unique,
 * jusqu'au nombre visé ; puis on vérifie que la difficulté correspond (singletons suffisants ou non).
 * Quelques essais au plus : au-delà, la dernière grille est gardée (elle reste valide et à solution unique).
 */
export function generate(level: Level, rand: () => number, maxTries = 6): Puzzle {
  let last: Puzzle | null = null;
  for (let attempt = 0; attempt < maxTries; attempt++) {
    const solution = fullGrid(rand);
    const puzzle = [...solution];
    let givens = 81;
    for (const i of shuffled(Array.from({ length: 81 }, (_, k) => k), rand)) {
      if (givens <= TARGET[level].givens) break;
      const keep = puzzle[i]!;
      puzzle[i] = 0;
      if (countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
      else givens--;
    }
    last = { puzzle, solution };
    const singles = solvableWithSingles(puzzle);
    if (TARGET[level].singles === null || singles === TARGET[level].singles) return last;
  }
  return last!;
}

/** Cases en conflit : même chiffre qu'une autre case de la même ligne, colonne ou carré. */
export function conflicts(values: Grid): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < 81; i++) {
    const v = values[i];
    if (!v) continue;
    for (const p of PEERS[i]!) if (values[p] === v) out.add(i);
  }
  return out;
}

/** Combien de fois chaque chiffre est déjà placé (index 1 à 9). */
export function digitCounts(values: Grid): number[] {
  const counts = new Array(10).fill(0);
  for (const v of values) if (v) counts[v]++;
  return counts;
}

/** Retire `d` des notes des cases voisines de `i` (après avoir placé d en i). */
export function clearPeerNotes(notes: number[], i: number, d: number): number[] {
  const out = [...notes];
  for (const p of PEERS[i]!) out[p] = out[p]! & ~bit(d);
  return out;
}

export const toggleNote = (mask: number, d: number) => mask ^ bit(d);
export const hasNote = (mask: number, d: number) => (mask & bit(d)) !== 0;

export function isSolved(values: Grid, solution: Grid): boolean {
  return values.every((v, i) => v === solution[i]);
}

/** Grille en texte compact (81 chiffres, 0 = vide) pour la sauvegarde, et l'inverse. */
export const encode = (g: Grid) => g.join('');
export function decode(text: unknown): Grid | null {
  return typeof text === 'string' && /^[0-9]{81}$/.test(text) ? [...text].map(Number) : null;
}

/** « 7:05 », « 1:02:03 ». */
export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
