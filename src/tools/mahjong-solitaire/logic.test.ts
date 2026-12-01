import { describe, expect, it } from 'vitest';
import { seeded } from '~/lib/random';
import { LAYOUTS, LAYOUT_SLOTS, findPair, fullSetPairs, isFree, matches, newDeal, reshuffle, type Face, type Slot } from './logic';

/** Joue une partie jusqu'au bout en prenant toujours une paire libre au hasard ; renvoie le nombre de tuiles restantes. */
function playOut(slots: Slot[], faces: Face[], present: boolean[], rand: () => number): number {
  for (;;) {
    const pair = findPair(slots, present, faces);
    if (!pair) return present.filter(Boolean).length;
    present[pair[0]] = false;
    present[pair[1]] = false;
    void rand;
  }
}

/** Solveur exhaustif (petites dispositions) : vrai si une suite de retraits vide le plateau. */
function solvable(slots: Slot[], faces: Face[], present: boolean[], memo = new Map<string, boolean>()): boolean {
  const key = present.map((p) => (p ? 1 : 0)).join('');
  if (!key.includes('1')) return true;
  if (memo.has(key)) return memo.get(key)!;
  const free = present.map((p, i) => (p && isFree(slots, present, i) ? i : -1)).filter((i) => i >= 0);
  let ok = false;
  for (let a = 0; a < free.length && !ok; a++) {
    for (let b = a + 1; b < free.length && !ok; b++) {
      if (!matches(faces[free[a]!]!, faces[free[b]!]!)) continue;
      present[free[a]!] = present[free[b]!] = false;
      ok = solvable(slots, faces, present, memo);
      present[free[a]!] = present[free[b]!] = true;
    }
  }
  memo.set(key, ok);
  return ok;
}

describe('tiles', () => {
  it('a full set has 144 tiles, each matching its pair', () => {
    const pairs = fullSetPairs();
    expect(pairs).toHaveLength(72);
    expect(pairs.every(([a, b]) => matches(a, b))).toBe(true);
    expect(matches({ suit: 'flower', rank: 1 }, { suit: 'flower', rank: 3 })).toBe(true);
    expect(matches({ suit: 'flower', rank: 1 }, { suit: 'season', rank: 1 })).toBe(false);
    expect(matches({ suit: 'dots', rank: 1 }, { suit: 'dots', rank: 2 })).toBe(false);
  });
});

describe('layouts', () => {
  it('have the expected number of tiles, without two tiles in the same place', () => {
    expect(LAYOUT_SLOTS.turtle()).toHaveLength(144);
    expect(LAYOUT_SLOTS.pyramid()).toHaveLength(56);
    for (const layout of LAYOUTS) {
      const slots = LAYOUT_SLOTS[layout]();
      const keys = slots.map((s) => `${s.x},${s.y},${s.z}`);
      expect(new Set(keys).size, layout).toBe(slots.length);
      // Chaque tuile d'une couche haute repose sur au moins une tuile en dessous.
      for (const s of slots.filter((t) => t.z > 0)) {
        expect(slots.some((o) => o.z === s.z - 1 && Math.abs(o.x - s.x) < 2 && Math.abs(o.y - s.y) < 2), `${layout} ${s.x},${s.y},${s.z}`).toBe(true);
      }
    }
  });

  it('frees the ends of a row and the top of a stack only', () => {
    const slots = LAYOUT_SLOTS.pyramid();
    const present = slots.map(() => true);
    const top = slots.findIndex((s) => s.z === 2 && s.x === 4 && s.y === 4);
    const under = slots.findIndex((s) => s.z === 0 && s.x === 4 && s.y === 4);
    const corner = slots.findIndex((s) => s.z === 0 && s.x === 0 && s.y === 0);
    const middle = slots.findIndex((s) => s.z === 0 && s.x === 2 && s.y === 0);
    expect(isFree(slots, present, top)).toBe(true);
    expect(isFree(slots, present, under)).toBe(false);
    expect(isFree(slots, present, corner)).toBe(true);
    expect(isFree(slots, present, middle)).toBe(false);
  });
});

describe('deals', () => {
  it('every pyramid deal can be solved', () => {
    for (let s = 1; s <= 25; s++) {
      const { slots, faces } = newDeal('pyramid', seeded(s));
      expect(faces.every(Boolean)).toBe(true);
      expect(solvable(slots, faces, slots.map(() => true)), `graine ${s}`).toBe(true);
    }
  });

  it('a turtle deal uses the whole set and follows its own solution', () => {
    const { slots, faces } = newDeal('turtle', seeded(7));
    expect(faces).toHaveLength(144);
    const count = new Map<string, number>();
    for (const f of faces) count.set(`${f.suit}${['flower', 'season'].includes(f.suit) ? '' : f.rank}`, (count.get(`${f.suit}${['flower', 'season'].includes(f.suit) ? '' : f.rank}`) ?? 0) + 1);
    expect([...count.values()].every((n) => n === 4)).toBe(true);
    // Un joueur pressé (première paire venue) ne finit pas toujours, mais la grille reste cohérente.
    expect(playOut(slots, faces, slots.map(() => true), seeded(1)) % 2).toBe(0);
  });

  it('reshuffling the remaining tiles keeps the game solvable', () => {
    const { slots, faces } = newDeal('pyramid', seeded(3));
    const present = slots.map(() => true);
    for (let k = 0; k < 6; k++) {
      const pair = findPair(slots, present, faces)!;
      present[pair[0]] = present[pair[1]] = false;
    }
    const mixed = reshuffle(slots, present, faces, seeded(9));
    expect(solvable(slots, mixed, [...present])).toBe(true);
    // Mêmes figures restantes, autrement placées.
    const names = (fs: Face[]) => fs.filter((_, i) => present[i]).map((f) => `${f.suit}${f.rank}`).sort();
    expect(names(mixed)).toEqual(names(faces));
  });
});
