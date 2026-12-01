/**
 * Moteur du mahjong solitaire. Positions en demi-tuiles : une tuile occupe x..x+2 et y..y+2 sur sa couche z.
 * Les donnes sont construites à l'envers (on retire des paires libres d'une disposition pleine et on leur donne
 * la même figure) : la suite des retraits est une solution, donc chaque donne est soluble.
 */

export interface Slot {
  x: number;
  y: number;
  z: number;
}

/* ---------------- Figures ---------------- */

export type Suit = 'dots' | 'bamboo' | 'characters' | 'wind' | 'dragon' | 'flower' | 'season';

export interface Face {
  suit: Suit;
  /** 1 à 9 pour les familles, 1 à 4 pour vents (est, sud, ouest, nord), fleurs et saisons, 1 à 3 pour les dragons (rouge, vert, blanc). */
  rank: number;
}

/** Fleurs et saisons s'associent entre elles quelle que soit la valeur ; les autres figures doivent être identiques. */
export function matches(a: Face, b: Face): boolean {
  if (a.suit !== b.suit) return false;
  return a.suit === 'flower' || a.suit === 'season' || a.rank === b.rank;
}

/** Les 144 tuiles d'un jeu, groupées en paires qui s'associent (4 exemplaires = 2 paires par figure ordinaire). */
export function fullSetPairs(): [Face, Face][] {
  const pairs: [Face, Face][] = [];
  const twice = (face: Face) => pairs.push([face, face], [face, face]);
  for (const suit of ['dots', 'bamboo', 'characters'] as const) for (let rank = 1; rank <= 9; rank++) twice({ suit, rank });
  for (let rank = 1; rank <= 4; rank++) twice({ suit: 'wind', rank });
  for (let rank = 1; rank <= 3; rank++) twice({ suit: 'dragon', rank });
  for (const suit of ['flower', 'season'] as const) {
    pairs.push([{ suit, rank: 1 }, { suit, rank: 2 }], [{ suit, rank: 3 }, { suit, rank: 4 }]);
  }
  return pairs;
}

/* ---------------- Dispositions ---------------- */

export const LAYOUTS = ['pyramid', 'turtle'] as const;
export type Layout = (typeof LAYOUTS)[number];

function rect(z: number, x0: number, y0: number, cols: number, rows: number): Slot[] {
  const out: Slot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * 2, y: y0 + r * 2, z });
  return out;
}

/** La Tortue classique : 144 tuiles sur 5 couches. */
function turtle(): Slot[] {
  const slots: Slot[] = [];
  // Couche 0 : 8 rangées de largeurs 12, 8, 10, 12, 12, 10, 8, 12, plus 1 tuile à gauche et 2 à droite au milieu.
  const rows: [number, number][] = [[1, 12], [3, 8], [2, 10], [1, 12], [1, 12], [2, 10], [3, 8], [1, 12]];
  rows.forEach(([start, count], r) => slots.push(...rect(0, start * 2, r * 2, count, 1)));
  slots.push({ x: 0, y: 7, z: 0 }, { x: 26, y: 7, z: 0 }, { x: 28, y: 7, z: 0 });
  slots.push(...rect(1, 8, 2, 6, 6));
  slots.push(...rect(2, 10, 4, 4, 4));
  slots.push(...rect(3, 12, 6, 2, 2));
  slots.push({ x: 13, y: 7, z: 4 });
  return slots;
}

/** Pyramide de 56 tuiles, en portrait : pensée pour un téléphone (6 tuiles de large). */
function pyramid(): Slot[] {
  return [...rect(0, 0, 0, 6, 6), ...rect(1, 2, 2, 4, 4), ...rect(2, 4, 4, 2, 2)];
}

export const LAYOUT_SLOTS: Record<Layout, () => Slot[]> = { turtle, pyramid };

/* ---------------- Règles ---------------- */

const overlaps = (a: Slot, b: Slot) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;

/**
 * Tuile libre : rien posé dessus (même en partie) et au moins un côté, gauche ou droit, dégagé sur sa couche.
 * `present[i]` dit si la case i porte encore une tuile.
 */
export function isFree(slots: readonly Slot[], present: readonly boolean[], i: number): boolean {
  const s = slots[i]!;
  let left = false;
  let right = false;
  for (let j = 0; j < slots.length; j++) {
    if (j === i || !present[j]) continue;
    const o = slots[j]!;
    if (o.z === s.z + 1 && overlaps(s, o)) return false;
    if (o.z === s.z && Math.abs(o.y - s.y) < 2) {
      if (o.x === s.x - 2) left = true;
      else if (o.x === s.x + 2) right = true;
    }
  }
  return !(left && right);
}

export function freeIndexes(slots: readonly Slot[], present: readonly boolean[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < slots.length; i++) if (present[i] && isFree(slots, present, i)) out.push(i);
  return out;
}

/** Une paire libre qui s'associe, ou null s'il n'y a plus de coup. */
export function findPair(slots: readonly Slot[], present: readonly boolean[], faces: readonly Face[]): [number, number] | null {
  const free = freeIndexes(slots, present);
  for (let a = 0; a < free.length; a++) {
    for (let b = a + 1; b < free.length; b++) {
      if (matches(faces[free[a]!]!, faces[free[b]!]!)) return [free[a]!, free[b]!];
    }
  }
  return null;
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/**
 * Donne soluble sur les cases `cells` (toutes les cases de la disposition au départ, ou les cases restantes pour un mélange).
 * Renvoie les figures par case, ou null si la construction a échoué (on réessaie avec un autre tirage).
 */
function buildOnce(slots: readonly Slot[], cells: readonly number[], pairs: [Face, Face][], rand: () => number): (Face | null)[] | null {
  const present = slots.map((_, i) => cells.includes(i));
  const faces: (Face | null)[] = slots.map(() => null);
  const order = shuffle([...pairs], rand);
  for (const [fa, fb] of order) {
    const free = shuffle(freeIndexes(slots, present), rand);
    if (free.length < 2) return null;
    // Préférer des tuiles éloignées : moins de paires posées l'une sur l'autre, donnes plus intéressantes.
    const a = free[0]!;
    const b = free.find((i) => i !== a && !(slots[i]!.z !== slots[a]!.z && overlaps(slots[i]!, slots[a]!))) ?? free[1]!;
    present[a] = false;
    present[b] = false;
    faces[a] = fa;
    faces[b] = fb;
  }
  return faces;
}

export function deal(slots: readonly Slot[], cells: readonly number[], pairs: [Face, Face][], rand: () => number): (Face | null)[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const faces = buildOnce(slots, cells, pairs, rand);
    if (faces) return faces;
  }
  throw new Error('deal');
}

/** Paires de figures pour n cases (n pair) : un jeu complet pour 144, sinon des paires tirées au hasard. */
export function pairsFor(count: number, rand: () => number): [Face, Face][] {
  const all = fullSetPairs();
  if (count === all.length * 2) return all;
  return shuffle(all, rand).slice(0, count / 2);
}

/** Nouvelle partie : figures par case. */
export function newDeal(layout: Layout, rand: () => number): { slots: Slot[]; faces: Face[] } {
  const slots = LAYOUT_SLOTS[layout]();
  const faces = deal(
    slots,
    slots.map((_, i) => i),
    pairsFor(slots.length, rand),
    rand,
  ) as Face[];
  return { slots, faces };
}

/**
 * Mélange les tuiles restantes en gardant une partie soluble : les figures restantes sont regroupées en paires
 * qui s'associent puis redistribuées comme une donne neuve sur les cases restantes.
 */
export function reshuffle(slots: readonly Slot[], present: readonly boolean[], faces: readonly Face[], rand: () => number): Face[] {
  const cells = slots.map((_, i) => i).filter((i) => present[i]);
  const pool = cells.map((i) => faces[i]!);
  const pairs: [Face, Face][] = [];
  const used = new Set<number>();
  for (let a = 0; a < pool.length; a++) {
    if (used.has(a)) continue;
    const b = pool.findIndex((f, j) => j !== a && !used.has(j) && matches(pool[a]!, f));
    if (b === -1) throw new Error('unpaired');
    used.add(a).add(b);
    pairs.push([pool[a]!, pool[b]!]);
  }
  const dealt = deal(slots, cells, pairs, rand);
  return faces.map((f, i) => dealt[i] ?? f);
}
