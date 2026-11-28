import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  PEERS,
  UNITS,
  clearPeerNotes,
  conflicts,
  countSolutions,
  decode,
  digitCounts,
  encode,
  formatTime,
  fullGrid,
  generate,
  hashSeed,
  isSolved,
  localDay,
  seeded,
  solvableWithSingles,
  solve,
  toggleNote,
  hasNote,
} from './logic';

/** Grille classique à solution unique (« Wikipedia »). */
const CLASSIC = decode('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const CLASSIC_SOLUTION = decode('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;

const valid = (g: number[]) =>
  UNITS.every((u) => {
    const digits = u.map((i) => g[i]).sort();
    return digits.join('') === '123456789';
  });

describe('structure', () => {
  it('gives every cell 20 peers and builds 27 units', () => {
    expect(PEERS.every((p) => p.length === 20)).toBe(true);
    expect(UNITS).toHaveLength(27);
  });
});

describe('solver', () => {
  it('solves a known puzzle and finds it unique', () => {
    expect(solve(CLASSIC)).toEqual(CLASSIC_SOLUTION);
    expect(countSolutions(CLASSIC)).toBe(1);
  });

  it('detects several solutions and impossible grids', () => {
    expect(countSolutions(new Array(81).fill(0), 2)).toBe(2);
    const broken = [...CLASSIC];
    broken[2] = 5; // deux 5 sur la première ligne
    expect(countSolutions(broken)).toBe(0);
  });

  it('knows which grids fall to singles', () => {
    expect(solvableWithSingles(CLASSIC)).toBe(true);
  });
});

describe('generator', () => {
  it('builds valid full grids', () => {
    expect(valid(fullGrid(seeded(1)))).toBe(true);
  });

  it('is reproducible from a seed (daily grid identical for everyone)', () => {
    expect(generate('medium', seeded(42))).toEqual(generate('medium', seeded(42)));
    expect(encode(generate('medium', seeded(42)).puzzle)).not.toBe(encode(generate('medium', seeded(43)).puzzle));
  });

  for (const level of LEVELS) {
    it(`makes a ${level} grid with a unique solution matching its solution`, () => {
      const { puzzle, solution } = generate(level, seeded(hashSeed(level)));
      expect(valid(solution)).toBe(true);
      expect(countSolutions(puzzle)).toBe(1);
      expect(solve(puzzle)).toEqual(solution);
      puzzle.forEach((v, i) => v && expect(v).toBe(solution[i]));
    });
  }

  it('gives fewer clues as the level rises', () => {
    const givens = LEVELS.map((l) => generate(l, seeded(7)).puzzle.filter(Boolean).length);
    for (let k = 1; k < givens.length; k++) expect(givens[k]).toBeLessThan(givens[k - 1]!);
    expect(solvableWithSingles(generate('easy', seeded(7)).puzzle)).toBe(true);
  });
});

describe('play helpers', () => {
  it('finds conflicts in rows, columns and boxes', () => {
    const g = new Array(81).fill(0);
    g[0] = 5;
    g[8] = 5; // même ligne
    g[40] = 3;
    g[50] = 3; // même carré central
    g[20] = 7; // seul
    expect([...conflicts(g)].sort((a, b) => a - b)).toEqual([0, 8, 40, 50]);
  });

  it('counts digits and checks a solved grid', () => {
    expect(digitCounts(CLASSIC_SOLUTION).slice(1)).toEqual(new Array(9).fill(9));
    expect(isSolved(CLASSIC_SOLUTION, CLASSIC_SOLUTION)).toBe(true);
    expect(isSolved(CLASSIC, CLASSIC_SOLUTION)).toBe(false);
  });

  it('toggles notes and clears them from peers', () => {
    let notes = new Array(81).fill(0);
    notes[1] = toggleNote(toggleNote(0, 4), 7);
    notes[80] = toggleNote(0, 4);
    expect(hasNote(notes[1], 4)).toBe(true);
    notes = clearPeerNotes(notes, 0, 4);
    expect(hasNote(notes[1], 4)).toBe(false);
    expect(hasNote(notes[1], 7)).toBe(true);
    expect(hasNote(notes[80], 4)).toBe(true);
  });

  it('encodes and decodes grids, rejecting bad data', () => {
    expect(decode(encode(CLASSIC))).toEqual(CLASSIC);
    expect(decode('123')).toBeNull();
    expect(decode(42)).toBeNull();
  });

  it('formats times and local days', () => {
    expect(formatTime(425000)).toBe('7:05');
    expect(formatTime(3723000)).toBe('1:02:03');
    expect(localDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
