import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';
import { countHashtags, countParagraphs, countSentences, countWords, graphemes, smsInfo, stats, xLength } from './logic';
import { COUNTER_STRINGS } from './strings';

describe('words', () => {
  it('counts like a word processor', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('Hello world')).toBe(2);
    expect(countWords("L'arbre est arc-en-ciel, aujourd'hui.")).toBe(4);
    expect(countWords('Prix : 15 € — environ')).toBe(3);
    expect(countWords('one\ntwo\tthree  four')).toBe(4);
    expect(countWords('🙂 ok')).toBe(1);
  });
});

describe('characters', () => {
  it('counts what the eye sees as one character', () => {
    expect(graphemes('🇫🇷👨‍👩‍👧').length).toBe(2);
    expect(graphemes('é').length).toBe(1);
    expect(graphemes('e\u0301').length).toBe(1);
    const s = stats('Un deux\n\ntrois.');
    expect(s.characters).toBe(15);
    expect(s.charactersNoSpaces).toBe(12);
  });
});

describe('sentences and paragraphs', () => {
  it('splits on end punctuation and blank lines', () => {
    expect(countSentences('')).toBe(0);
    expect(countSentences('One. Two! Three? Four… five')).toBe(5);
    expect(countSentences('Title\n\nBody text here.')).toBe(2);
    expect(countSentences('Version 2.5 is out.')).toBe(1);
    expect(countParagraphs('a\n\n\nb\nc\n')).toBe(3);
    expect(countParagraphs('  \n ')).toBe(0);
  });
});

describe('reading and speaking time', () => {
  it('uses 230 and 140 words per minute', () => {
    const text = Array.from({ length: 460 }, () => 'word').join(' ');
    expect(stats(text).readingSeconds).toBe(120);
    expect(stats(text).speakingSeconds).toBe(197);
  });
});

describe('hashtags', () => {
  it('counts real hashtags only', () => {
    expect(countHashtags('#one #two #3d #été')).toBe(4);
    expect(countHashtags('C# and #123 and a#b and &#39; and ##')).toBe(0);
    expect(countHashtags('#a\n#b,#c')).toBe(3);
  });
});

describe('X weighted length', () => {
  it('counts Latin text as 1, emoji and CJK as 2, links as 23', () => {
    expect(xLength('Hello')).toBe(5);
    expect(xLength('你好')).toBe(4);
    expect(xLength('👨‍👩‍👧')).toBe(2);
    expect(xLength('🇫🇷 ok')).toBe(5);
    expect(xLength('café')).toBe(4);
    expect(xLength('cafe\u0301')).toBe(4);
    expect(xLength('see https://example.com/a/very/long/path?with=query')).toBe(4 + 23);
    expect(xLength('www.benchbenchtool.com and example.fr')).toBe(23 + 5 + 23);
    expect(xLength('“quotes” – dash')).toBe(15);
  });
});

describe('SMS', () => {
  it('uses 160 GSM characters, or 70 as soon as one character is not GSM', () => {
    expect(smsInfo('')).toMatchObject({ messages: 0, encoding: 'gsm' });
    expect(smsInfo('a'.repeat(160))).toMatchObject({ messages: 1, single: 160 });
    expect(smsInfo('a'.repeat(161))).toMatchObject({ messages: 2, perPart: 153 });
    expect(smsInfo('a'.repeat(306))).toMatchObject({ messages: 2 });
    expect(smsInfo('a'.repeat(307))).toMatchObject({ messages: 3 });
    expect(smsInfo('Prix : 10 €')).toMatchObject({ encoding: 'gsm', length: 12 }); // € compte 2
    expect(smsInfo('Ça va ?')).toMatchObject({ encoding: 'gsm' });
    expect(smsInfo('ça va ?')).toMatchObject({ encoding: 'unicode', single: 70 }); // ç minuscule hors GSM
    expect(smsInfo('cœur')).toMatchObject({ encoding: 'unicode' });
    expect(smsInfo('🙂'.repeat(35))).toMatchObject({ length: 70, messages: 1 });
    expect(smsInfo('🙂'.repeat(36))).toMatchObject({ messages: 2, perPart: 67 });
  });
});

describe('limits', () => {
  it('have unique ids and a name in both languages', () => {
    expect(new Set(LIMITS.map((l) => l.id)).size).toBe(LIMITS.length);
    for (const l of LIMITS) {
      expect(COUNTER_STRINGS.en[`limit.${l.id}` as keyof (typeof COUNTER_STRINGS)['en']], l.id).toBeTruthy();
      expect(COUNTER_STRINGS.fr[`limit.${l.id}` as keyof (typeof COUNTER_STRINGS)['fr']], l.id).toBeTruthy();
    }
  });

  // Le tableau des pages suit exactement les limites de l'outil.
  for (const locale of ['en', 'fr'] as const) {
    it(`match the table of the ${locale} page`, () => {
      const md = readFileSync(`src/content/tools/${locale}/word-counter.md`, 'utf8');
      const rows = md
        .split(/\r?\n/)
        .filter((l) => /^\| [^-]/.test(l))
        .slice(1)
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
      const nf = new Intl.NumberFormat(locale);
      const expected = LIMITS.map((l) => [l.network, COUNTER_STRINGS[locale][`limit.${l.id}` as keyof (typeof COUNTER_STRINGS)['en']], `${l.approx ? '≈ ' : ''}${nf.format(l.max)}`.replace(/\u202f|\u00a0/g, ' ')]);
      expect(rows.map((r) => [r[0], r[1], r[2]!.replace(/\u202f|\u00a0/g, ' ')])).toEqual(expected);
    });
  }
});
