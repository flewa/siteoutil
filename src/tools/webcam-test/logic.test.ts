import { describe, expect, it } from 'vitest';
import { FrameCounter, describeResolution, lightingVerdict, lumaStats, qualityConstraints } from './logic';

const image = (r: number, g: number, b: number, n = 100) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => [r, g, b, 255][i % 4]!);

describe('qualité et résolution', () => {
  it('demande du 16:9 à la hauteur choisie', () => {
    expect(qualityConstraints('1080')).toEqual({ width: { ideal: 1920 }, height: { ideal: 1080 } });
    expect(qualityConstraints('720')).toEqual({ width: { ideal: 1280 }, height: { ideal: 720 } });
  });

  it('nomme les résolutions courantes, aussi en portrait', () => {
    expect(describeResolution(1920, 1080)).toEqual({ size: '1920 × 1080', name: 'Full HD' });
    expect(describeResolution(720, 1280).name).toBe('HD');
    expect(describeResolution(3840, 2160).name).toBe('4K');
    expect(describeResolution(320, 240).name).toBeNull();
  });
});

describe('FrameCounter', () => {
  it('mesure 30 images par seconde', () => {
    const c = new FrameCounter();
    for (let i = 0; i <= 30; i++) c.frame(i * (1000 / 30));
    expect(c.fps()).toBe(30);
  });

  it('attend une demi-seconde de mesures', () => {
    const c = new FrameCounter();
    c.frame(0);
    c.frame(33);
    expect(c.fps()).toBe(0);
  });

  it('ne garde que la dernière seconde', () => {
    const c = new FrameCounter();
    for (let i = 0; i < 60; i++) c.frame(i * 33); // ~30 i/s pendant 2 s
    for (let i = 0; i < 15; i++) c.frame(2000 + i * 66); // puis ~15 i/s
    expect(c.fps()).toBe(15);
  });
});

describe('éclairage', () => {
  it('calcule la luminosité moyenne et les pixels brûlés', () => {
    const white = lumaStats(image(255, 255, 255));
    expect(white.mean).toBeCloseTo(255, 5);
    expect(white.clipped).toBe(1);
    expect(lumaStats(image(0, 0, 0)).mean).toBe(0);
  });

  it('donne un verdict pour chaque cas', () => {
    expect(lightingVerdict(lumaStats(image(10, 10, 10)))).toBe('dark');
    expect(lightingVerdict(lumaStats(image(60, 60, 60)))).toBe('dim');
    expect(lightingVerdict(lumaStats(image(130, 120, 110)))).toBe('good');
    expect(lightingVerdict(lumaStats(image(252, 252, 252)))).toBe('bright');
  });
});
