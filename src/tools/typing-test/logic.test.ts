import { describe, expect, it } from 'vitest';
import { band, compareWord, computeStats, fold, isRightChar, parseBests, pickWords, sameWord, usableWords } from './logic';
import { WORDS, WORD_LANGS } from './words';

describe('fold', () => {
  it('treats composed and decomposed accents as the same letter', () => {
    expect(fold('été', false)).toBe('été');
  });

  it('drops accents only when asked', () => {
    expect(fold('Größe café niño', true)).toBe('Große cafe nino');
    expect(fold('café', false)).toBe('café');
  });
});

describe('compareWord', () => {
  it('marks each typed letter', () => {
    expect(compareWord('maison', 'mai', false)).toEqual({ states: ['correct', 'correct', 'correct'], remaining: 3 });
    expect(compareWord('maison', 'mia', false).states).toEqual(['correct', 'wrong', 'wrong']);
    expect(compareWord('oui', 'ouii', false)).toEqual({ states: ['correct', 'correct', 'correct', 'extra'], remaining: 0 });
  });

  it('is case-sensitive (German nouns)', () => {
    expect(sameWord('Haus', 'haus', false)).toBe(false);
  });

  it('accepts missing accents when they are optional', () => {
    expect(sameWord('été', 'ete', true)).toBe(true);
    expect(sameWord('été', 'ete', false)).toBe(false);
    expect(isRightChar('été', 'e', 0, true)).toBe(true);
    expect(isRightChar('été', 'e', 0, false)).toBe(false);
  });
});

describe('computeStats', () => {
  it('counts correct words and their spaces for net WPM', () => {
    // 2 mots justes de 4 lettres + espaces = 10 caractères = 2 mots standard, en 30 s → 4 MPM.
    const s = computeStats(
      [
        { expected: 'chat', typed: 'chat' },
        { expected: 'chien', typed: 'chein' },
        { expected: 'bleu', typed: 'bleu' },
      ],
      null,
      30000,
      15,
      3,
      false,
    );
    expect(s.wpm).toBe(4);
    expect(s.raw).toBe(6);
    expect(s.cpm).toBe(20);
    expect(s.accuracy).toBe(80);
    expect(s.correctWords).toBe(2);
    expect(s.wrongWords).toEqual([{ expected: 'chien', typed: 'chein' }]);
  });

  it('counts a correct partial word at the end, but not a wrong one', () => {
    const good = computeStats([], { expected: 'maison', typed: 'mais' }, 60000, 4, 0, false);
    const bad = computeStats([], { expected: 'maison', typed: 'masi' }, 60000, 4, 2, false);
    expect(good.cpm).toBe(4);
    expect(bad.cpm).toBe(0);
    expect(bad.raw).toBe(1);
  });

  it('starts at 100% accuracy and never divides by zero', () => {
    const s = computeStats([], null, 0, 0, 0, false);
    expect(s).toMatchObject({ wpm: 0, raw: 0, accuracy: 100, correctWords: 0 });
  });
});

describe('band', () => {
  it('places a score in a band', () => {
    expect(band(10)).toBe('beginner');
    expect(band(40)).toBe('average');
    expect(band(55)).toBe('good');
    expect(band(80)).toBe('fast');
    expect(band(120)).toBe('expert');
  });
});

describe('usableWords', () => {
  it('leaves out words with ß when accents are optional', () => {
    expect(usableWords(['groß', 'Haus'], true)).toEqual(['Haus']);
    expect(usableWords(['groß', 'Haus'], false)).toEqual(['groß', 'Haus']);
  });
});

describe('pickWords', () => {
  it('never repeats a word twice in a row', () => {
    let i = 0;
    const words = pickWords(['a', 'b', 'c'], 50, () => [0.1, 0.1, 0.5, 0.5, 0.9][i++ % 5]!);
    for (let k = 1; k < words.length; k++) expect(words[k]).not.toBe(words[k - 1]);
  });
});

describe('word lists', () => {
  it('have enough distinct words, without spaces or apostrophes', () => {
    for (const lang of WORD_LANGS) {
      const list = WORDS[lang];
      expect(list.length, lang).toBeGreaterThanOrEqual(150);
      expect(new Set(list).size, lang).toBe(list.length);
      for (const w of list) expect(w, lang).toMatch(/^[\p{L}]+$/u);
    }
  });

  it('only use letters found on the usual keyboards of the language', () => {
    expect(WORDS.fr.join('')).not.toMatch(/[œæ]/);
  });
});

describe('parseBests', () => {
  it('keeps only valid records', () => {
    expect(parseBests('{"fr-60":55,"en-15":"x","bad":3,"de-120":-1}')).toEqual({ 'fr-60': 55 });
    expect(parseBests('[1]')).toEqual({});
    expect(parseBests('oops')).toEqual({});
  });
});
