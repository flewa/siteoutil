import { describe, expect, it } from 'vitest';
import { KEY_OFFSETS, FALLBACK_LABELS, SONGS, SONG_NOTES, frequency, isBlack, keysFrom, noteName, spokenName, stepWhite } from './notes';

describe('notes', () => {
  it('tunes A4 to 440 Hz and middle C to 261.63 Hz', () => {
    expect(frequency(69)).toBe(440);
    expect(frequency(60)).toBeCloseTo(261.63, 2);
    expect(frequency(81)).toBe(880);
  });

  it('names notes in English and in the French convention', () => {
    expect(noteName(60, 'en')).toBe('C4');
    expect(noteName(60, 'fr')).toBe('do 3');
    expect(noteName(70, 'en')).toBe('A♯4');
    expect(spokenName(61, 'en')).toBe('C sharp 4');
    expect(spokenName(61, 'fr')).toBe('do dièse 3');
  });

  it('knows black keys', () => {
    expect([60, 61, 62, 63, 64, 65, 66].map(isBlack)).toEqual([false, true, false, true, false, false, true]);
  });

  it('lays out a keyboard from a white key, without a trailing black key', () => {
    expect(keysFrom(60, 8)).toEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72]);
    expect(keysFrom(55, 3)).toEqual([55, 56, 57, 58, 59]);
    expect(stepWhite(64, 1)).toBe(65);
    expect(stepWhite(60, -1)).toBe(59);
    expect(stepWhite(62, 1)).toBe(64);
  });

  it('maps the middle row to white keys and the top row to black keys', () => {
    for (const [code, offset] of Object.entries(KEY_OFFSETS)) {
      const black = isBlack(60 + offset);
      const topRow = ['KeyW', 'KeyE', 'KeyT', 'KeyY', 'KeyU', 'KeyO', 'KeyP'].includes(code);
      expect(black, code).toBe(topRow);
      expect(FALLBACK_LABELS.en[code], code).toBeTruthy();
      expect(FALLBACK_LABELS.fr[code], code).toBeTruthy();
    }
  });
});

describe('songs', () => {
  it('only use known notes, within about an octave and a half', () => {
    for (const song of SONGS) {
      const notes = SONG_NOTES[song];
      expect(notes.length, song).toBeGreaterThan(20);
      expect(notes.every((n) => Number.isInteger(n) && !isBlack(n)), song).toBe(true);
      expect(Math.max(...notes) - Math.min(...notes), song).toBeLessThanOrEqual(19);
    }
  });

  it('start with the right tunes', () => {
    expect(SONG_NOTES.twinkle.slice(0, 7)).toEqual([60, 60, 67, 67, 69, 69, 67]);
    expect(SONG_NOTES.odeToJoy.slice(0, 4)).toEqual([64, 64, 65, 67]);
  });
});
