import { describe, expect, it } from 'vitest';
import {
  MAX_ENTRIES,
  PALETTE,
  colorIndex,
  easeOut,
  indexAt,
  parseEntries,
  randomInt,
  randomUnit,
  removeOnce,
  shortLabel,
  shuffle,
  sortEntries,
  targetRotation,
} from './logic';

/** Source déterministe : renvoie les valeurs données, en boucle. */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe('parseEntries', () => {
  it('keeps one trimmed entry per non-empty line', () => {
    expect(parseEntries('  Alex \r\n\nSam\n   \nJordan')).toEqual(['Alex', 'Sam', 'Jordan']);
  });

  it('caps the number of entries', () => {
    const text = Array.from({ length: MAX_ENTRIES + 10 }, (_, i) => `n${i}`).join('\n');
    expect(parseEntries(text)).toHaveLength(MAX_ENTRIES);
  });
});

describe('randomInt', () => {
  it('rejects values that would bias the result', () => {
    // n = 3 : la limite est 4 294 967 295 ; 0xFFFFFFFF est rejeté, puis 7 → 7 % 3 = 1.
    expect(randomInt(3, seq(0xffffffff, 7))).toBe(1);
  });

  it('is uniform over many draws', () => {
    let s = 12345;
    const lcg = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0);
    const counts = [0, 0, 0, 0, 0];
    for (let i = 0; i < 50000; i++) counts[randomInt(5, lcg)]! += 1;
    for (const c of counts) expect(Math.abs(c - 10000)).toBeLessThan(400);
  });

  it('refuses an empty range', () => {
    expect(() => randomInt(0, seq(1))).toThrow(RangeError);
  });

  it('maps to [0, 1)', () => {
    expect(randomUnit(seq(0))).toBe(0);
    expect(randomUnit(seq(0xffffffff))).toBeLessThan(1);
  });
});

describe('wheel geometry', () => {
  it('finds the slice under the top pointer', () => {
    expect(indexAt(0, 4)).toBe(0);
    // Roue tournée de 10° dans le sens horaire : la fin de la dernière part passe sous le pointeur.
    expect(indexAt(10, 4)).toBe(3);
    expect(indexAt(-10, 4)).toBe(0);
    expect(indexAt(-100, 4)).toBe(1);
    expect(indexAt(720 + 270, 4)).toBe(1);
  });

  it('stops on the chosen slice, always moving forward', () => {
    for (const current of [0, 123.4, 1800.5, -40]) {
      for (let index = 0; index < 7; index++) {
        const r = targetRotation(current, index, 7, 0.5);
        expect(indexAt(r, 7)).toBe(index);
        expect(r).toBeGreaterThan(current + 4 * 360);
      }
    }
  });

  it('eases out from 0 to 1', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.9);
    expect(easeOut(2)).toBe(1);
  });
});

describe('list tools', () => {
  it('shuffles without losing entries', () => {
    const list = ['a', 'b', 'c', 'd', 'e'];
    const out = shuffle(list, seq(3, 1, 4, 1, 5, 9, 2, 6));
    expect([...out].sort()).toEqual(list);
    expect(list).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('sorts with locale rules and natural numbers', () => {
    expect(sortEntries(['élodie', 'Zoé', 'adam', '10', '2'], 'fr')).toEqual(['2', '10', 'adam', 'élodie', 'Zoé']);
  });

  it('removes only the first occurrence', () => {
    expect(removeOnce(['a', 'b', 'a'], 'a')).toEqual(['b', 'a']);
    expect(removeOnce(['a'], 'z')).toEqual(['a']);
  });

  it('shortens long labels without cutting a character in half', () => {
    expect(shortLabel('abcdef', 4)).toBe('abc…');
    expect(shortLabel('😀😀😀😀😀', 3)).toBe('😀😀…');
    expect(shortLabel('abc', 4)).toBe('abc');
  });
});

describe('colors', () => {
  it('never gives the same color to neighbouring slices', () => {
    for (let n = 2; n <= 40; n++) {
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        if (n === 2 || i !== next) expect(colorIndex(i, n), `n=${n} i=${i}`).not.toBe(colorIndex(next, n));
      }
    }
  });

  it('keeps text readable on every slice (≥ 4.5:1)', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    for (const { fill, text } of PALETTE) {
      const [a, b] = [lum(fill), lum(text)].sort((x, y) => y - x);
      expect((a! + 0.05) / (b! + 0.05), fill).toBeGreaterThanOrEqual(4.5);
    }
  });
});
