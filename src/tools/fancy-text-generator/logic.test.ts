import { describe, expect, it } from 'vitest';
import { STYLES, coverage, stylize } from './logic';

const cps = (s: string) => Array.from(s, (c) => c.codePointAt(0)!.toString(16));

describe('stylize', () => {
  it('maps letters and digits to mathematical alphabets', () => {
    expect(cps(stylize('Ab1', 'bold'))).toEqual(['1d400', '1d41b', '1d7cf']);
    expect(cps(stylize('Az', 'monospace'))).toEqual(['1d670', '1d6a3']);
    expect(cps(stylize('R', 'doubleStruck'))).toEqual(['211d']);
  });

  it('fills the holes of the mathematical alphabets', () => {
    expect(cps(stylize('h', 'italic'))).toEqual(['210e']);
    expect(cps(stylize('BEg', 'script'))).toEqual(['212c', '2130', '210a']);
    expect(cps(stylize('CZ', 'fraktur'))).toEqual(['212d', '2128']);
  });

  it('keeps accents on styled letters', () => {
    const out = stylize('été', 'bold');
    expect(out.normalize('NFD').match(/\p{M}/gu)?.length).toBe(2);
    expect(cps(out)[0]).toBe('1d41e');
  });

  it('leaves what a style cannot draw unchanged', () => {
    expect(stylize('a-b !', 'circledNegative').endsWith(' !')).toBe(true);
    expect(stylize('q', 'superscript')).toBe('q');
    expect(coverage('q', 'superscript')).toBe(0);
    expect(coverage('abc', 'superscript')).toBe(1);
    expect(coverage('été', 'bold')).toBe(1);
    expect(coverage('aβ', 'bold')).toBe(0.5);
  });

  it('turns text upside down and reverses it', () => {
    expect(stylize('hello!', 'upsideDown')).toBe('¡ollǝɥ');
  });

  it('strikes or underlines every visible character', () => {
    const s = stylize('ab c', 'strikethrough');
    expect(Array.from(s).filter((c) => c.codePointAt(0) === 0x336)).toHaveLength(3);
    expect(Array.from(stylize('ab', 'underline')).filter((c) => c.codePointAt(0) === 0x332)).toHaveLength(2);
  });

  it('transforms a full sample in every style', () => {
    for (const style of STYLES) {
      const out = stylize('Bonjour, ça va ? 2026', style);
      expect(out.length, style).toBeGreaterThan(0);
      expect(out, style).not.toBe('Bonjour, ça va ? 2026');
    }
  });

  it('small caps and fullwidth', () => {
    expect(stylize('Small', 'smallCaps')).toBe('ꜱᴍᴀʟʟ');
    expect(cps(stylize('A b', 'fullwidth'))).toEqual(['ff21', '3000', 'ff42']);
  });
});
