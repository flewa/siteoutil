import { describe, expect, it } from 'vitest';
import { LevelMonitor, levelPercent, micErrorKind, peakDb, pickMimeType, rmsDb } from './logic';

const sine = (amplitude: number, n = 1024) => Float32Array.from({ length: n }, (_, i) => amplitude * Math.sin((2 * Math.PI * i) / 64));

describe('mesures', () => {
  it('une sinusoïde pleine échelle vaut −3 dB RMS et 0 dB crête', () => {
    expect(rmsDb(sine(1))).toBeCloseTo(-3.01, 1);
    expect(peakDb(sine(1))).toBeCloseTo(0, 1);
  });

  it('le silence numérique vaut −∞ et une barre vide', () => {
    expect(rmsDb(new Float32Array(256))).toBe(-Infinity);
    expect(levelPercent(-Infinity)).toBe(0);
  });

  it('convertit les dB en position de barre, bornée', () => {
    expect(levelPercent(-60)).toBe(0);
    expect(levelPercent(-30)).toBe(50);
    expect(levelPercent(0)).toBe(100);
    expect(levelPercent(6)).toBe(100);
  });
});

describe('LevelMonitor', () => {
  const feed = (m: LevelMonitor, rms: number, peak: number, count = 10, start = 0) => {
    for (let i = 0; i < count; i++) m.push(rms, peak, start + i * 50);
  };

  it('attend quelques mesures avant de juger', () => {
    const m = new LevelMonitor();
    feed(m, -20, -6, 3);
    expect(m.verdict()).toBe('waiting');
  });

  it('distingue aucun son, trop faible, bon et saturé', () => {
    const silent = new LevelMonitor();
    feed(silent, -90, -85);
    expect(silent.verdict()).toBe('silent');

    const quiet = new LevelMonitor();
    feed(quiet, -50, -40);
    expect(quiet.verdict()).toBe('quiet');

    const good = new LevelMonitor();
    feed(good, -60, -50, 8);
    feed(good, -22, -8, 2, 400); // la voix entre deux silences
    expect(good.verdict()).toBe('good');

    const clip = new LevelMonitor();
    feed(clip, -6, 0, 10);
    expect(clip.verdict()).toBe('clipping');
  });

  it('un seul choc saturé ne suffit pas', () => {
    const m = new LevelMonitor();
    feed(m, -25, -10, 9);
    m.push(-10, 0, 500);
    expect(m.verdict()).toBe('good');
  });

  it('oublie les mesures plus vieilles que la fenêtre', () => {
    const m = new LevelMonitor(1000);
    feed(m, -10, 0, 10, 0);
    feed(m, -25, -10, 10, 5000);
    expect(m.verdict()).toBe('good');
  });
});

describe('erreurs et formats', () => {
  it('classe les erreurs de getUserMedia', () => {
    expect(micErrorKind({ name: 'NotAllowedError' })).toBe('denied');
    expect(micErrorKind({ name: 'NotFoundError' })).toBe('nodevice');
    expect(micErrorKind({ name: 'NotReadableError' })).toBe('busy');
    expect(micErrorKind(new Error('x'))).toBe('unknown');
    expect(micErrorKind(null)).toBe('unknown');
  });

  it('choisit le premier format d’enregistrement pris en charge', () => {
    expect(pickMimeType((t) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(pickMimeType(() => false)).toBeUndefined();
  });
});
