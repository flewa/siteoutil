import { describe, expect, it } from 'vitest';
import { seeded } from '~/lib/random';
import { LOCALES } from '~/i18n/config';
import { LEVELS, LEVEL_SPECS, countOccurrences, fold, generate, lineCells, matchPlacement, pickWords } from './logic';
import { FILL_LETTERS, THEMES, WORDS } from './words';

describe('fold', () => {
  it('writes words the way a grid shows them', () => {
    expect(fold('éléphant')).toBe('ELEPHANT');
    expect(fold('Œuf')).toBe('OEUF');
    expect(fold('arc-en-ciel')).toBe('ARCENCIEL');
    expect(fold('île')).toBe('ILE');
    expect(fold('huître')).toBe('HUITRE');
  });
});

describe('word lists', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      it(`${locale} / ${theme}: enough clean words`, () => {
        const list = WORDS[locale][theme];
        const folded = list.map(fold);
        expect(list.length).toBeGreaterThanOrEqual(22);
        expect(new Set(folded).size, 'doublon').toBe(folded.length);
        for (const f of folded) {
          expect(f, f).toMatch(/^[A-Z]{3,13}$/);
          expect([...f].reverse().join(''), `${f} est un palindrome`).not.toBe(f);
        }
        // De quoi remplir le niveau difficile, même après avoir écarté les mots contenus dans d'autres.
        for (const level of LEVELS) {
          const { words, size } = LEVEL_SPECS[level];
          for (let s = 1; s <= 5; s++) expect(pickWords(list, words, size, seeded(s)).length).toBe(words);
        }
      });
    }
  }
});

describe('pickWords', () => {
  it('never keeps a word hidden inside another one, even backwards', () => {
    const list = ['rain', 'rainbow', 'wobniar', 'violin', 'cello'];
    for (let s = 1; s < 30; s++) {
      const picked = pickWords(list, 5, 13, seeded(s)).map(fold);
      for (const a of picked)
        for (const b of picked) if (a !== b) expect(b.includes(a) || b.includes([...a].reverse().join(''))).toBe(false);
    }
  });

  it('respects the maximum length', () => {
    expect(pickWords(['gingerbread', 'elf', 'star', 'holly'], 4, 5, seeded(1)).sort()).toEqual(['elf', 'holly', 'star']);
  });
});

describe('generate', () => {
  it('places every word exactly once, in the allowed directions', () => {
    for (const locale of LOCALES) {
      for (const level of LEVELS) {
        for (const theme of THEMES) {
          const spec = LEVEL_SPECS[level];
          const rand = seeded(theme.length * 7 + level.length);
          const words = pickWords(WORDS[locale][theme], spec.words, spec.size, rand);
          const p = generate(words, level, FILL_LETTERS[locale], rand);
          expect(p.grid).toHaveLength(spec.size * spec.size);
          expect(p.grid.every((l) => /^[A-Z]$/.test(l))).toBe(true);
          expect(p.placements).toHaveLength(spec.words);
          for (const pl of p.placements) {
            expect(pl.cells.map((c) => p.grid[c]).join('')).toBe(pl.letters);
            expect(countOccurrences(p.grid, p.size, pl.letters)).toBe(1);
            const step = pl.cells[1]! - pl.cells[0]!;
            const dir = [Math.round(step / spec.size), step - Math.round(step / spec.size) * spec.size];
            expect(spec.dirs.some(([dr, dc]) => dr === dir[0] && dc === dir[1]), `${pl.letters} ${dir}`).toBe(true);
          }
        }
      }
    }
  });

  it('gives the same grid for the same seed', () => {
    const words = ['lion', 'tiger', 'zebra', 'panda'];
    const a = generate(words, 'medium', FILL_LETTERS.en, seeded(42));
    const b = generate(words, 'medium', FILL_LETTERS.en, seeded(42));
    expect(a).toEqual(b);
  });

  it('easy grids only read left to right and top to bottom', () => {
    const words = pickWords(WORDS.en.animals, 8, 10, seeded(3));
    const p = generate(words, 'easy', FILL_LETTERS.en, seeded(3));
    for (const pl of p.placements) expect([1, 10]).toContain(pl.cells[1]! - pl.cells[0]!);
  });
});

describe('lineCells', () => {
  const size = 10;
  it('snaps to the nearest of the 8 directions', () => {
    expect(lineCells(size, 0, 4)).toEqual([0, 1, 2, 3, 4]);
    expect(lineCells(size, 0, 31)).toEqual([0, 10, 20, 30]); // 3 lignes, 1 colonne : vertical
    expect(lineCells(size, 0, 33)).toEqual([0, 11, 22, 33]);
    expect(lineCells(size, 0, 32)).toEqual([0, 11, 22, 33].slice(0, 4)); // 3 lignes, 2 colonnes : diagonale
    expect(lineCells(size, 44, 40)).toEqual([44, 43, 42, 41, 40]);
    expect(lineCells(size, 44, 44)).toEqual([44]);
    expect(lineCells(size, 90, 9)).toEqual([90, 81, 72, 63, 54, 45, 36, 27, 18, 9]);
  });
});

describe('matchPlacement', () => {
  it('accepts a word selected in either direction, once', () => {
    const placements = [{ word: 'lion', letters: 'LION', cells: [0, 1, 2, 3] }];
    expect(matchPlacement(placements, [0, 1, 2, 3], new Set())).toBe(0);
    expect(matchPlacement(placements, [3, 2, 1, 0], new Set())).toBe(0);
    expect(matchPlacement(placements, [0, 1, 2], new Set())).toBe(-1);
    expect(matchPlacement(placements, [0, 1, 2, 3], new Set([0]))).toBe(-1);
  });
});
