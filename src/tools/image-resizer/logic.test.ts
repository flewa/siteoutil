import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  clampSide,
  clampView,
  fillView,
  fitView,
  isUpscaled,
  minZoomPercent,
  outputFileName,
  panBy,
  positionPercent,
  ratioLabel,
  setPosition,
  showsBackground,
  visibleArea,
  zoomAt,
  zoomPercent,
} from './logic';
import { DEFAULT_PRESET, NETWORKS, NETWORK_NAMES, PRESETS, presetById } from './presets';
import { RESIZER_STRINGS } from './strings';

const photo = { w: 4000, h: 3000 }; // paysage 4:3
const square = { w: 1080, h: 1080 };
const story = { w: 1080, h: 1920 };

describe('fillView / fitView', () => {
  it('fills the frame, centered, cropping the longer side', () => {
    const v = fillView(photo, square);
    expect(v.scale).toBeCloseTo(1080 / 3000);
    expect(v.y).toBeCloseTo(0);
    expect(v.x).toBeCloseTo((1080 - 4000 * v.scale) / 2);
    expect(showsBackground(v, photo, square)).toBe(false);
  });

  it('shows the whole image with background bands', () => {
    const v = fitView(photo, square);
    expect(v.scale).toBeCloseTo(1080 / 4000);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo((1080 - 3000 * v.scale) / 2);
    expect(showsBackground(v, photo, square)).toBe(true);
  });
});

describe('clampView', () => {
  it('never leaves an empty edge when the image is larger than the frame', () => {
    const v = clampView({ scale: 0.5, x: 100, y: -5000 }, photo, square);
    expect(v.x).toBe(0);
    expect(v.y).toBe(1080 - 3000 * 0.5);
  });

  it('keeps a smaller image entirely inside the frame', () => {
    const fit = fitView(photo, story);
    const v = clampView({ ...fit, y: -100 }, photo, story);
    expect(v.y).toBe(0);
    const v2 = clampView({ ...fit, y: 5000 }, photo, story);
    expect(v2.y + 3000 * v2.scale).toBeCloseTo(1920);
  });

  it('limits zoom between whole image and 4× the fill zoom', () => {
    expect(clampView({ scale: 0.001, x: 0, y: 0 }, photo, square).scale).toBeCloseTo(1080 / 4000);
    expect(clampView({ scale: 99, x: 0, y: 0 }, photo, square).scale).toBeCloseTo((1080 / 3000) * 4);
  });
});

describe('zoomAt', () => {
  it('keeps the anchor point fixed', () => {
    const v = fillView(photo, square);
    const ax = 300;
    const ay = 200;
    const before = { sx: (ax - v.x) / v.scale, sy: (ay - v.y) / v.scale };
    const z = zoomAt(v, v.scale * 2, ax, ay, photo, square);
    expect((ax - z.x) / z.scale).toBeCloseTo(before.sx);
    expect((ay - z.y) / z.scale).toBeCloseTo(before.sy);
  });

  it('reports the zoom relative to filling the frame', () => {
    const v = fillView(photo, square);
    expect(zoomPercent(v, photo, square)).toBe(100);
    expect(zoomPercent(zoomAt(v, v.scale * 1.5, 540, 540, photo, square), photo, square)).toBe(150);
    expect(minZoomPercent(photo, square)).toBe(75);
    expect(minZoomPercent(square, square)).toBe(100);
  });
});

describe('position', () => {
  it('works like CSS object-position', () => {
    const v = fillView(photo, square);
    expect(positionPercent(v, 'x', photo, square)).toBe(50);
    expect(positionPercent(v, 'y', photo, square)).toBeNull(); // pas de marge verticale
    expect(setPosition(v, 'x', 0, photo, square).x).toBeCloseTo(0);
    expect(setPosition(v, 'x', 100, photo, square).x).toBeCloseTo(1080 - 4000 * v.scale);
  });

  it('positions a smaller image inside the frame the same way', () => {
    const v = fitView(photo, story);
    expect(positionPercent(v, 'x', photo, story)).toBeNull();
    expect(setPosition(v, 'y', 0, photo, story).y).toBeCloseTo(0);
    const bottom = setPosition(v, 'y', 100, photo, story);
    expect(bottom.y + 3000 * bottom.scale).toBeCloseTo(1920);
  });

  it('pans by a delta within the limits', () => {
    const v = fillView(photo, square);
    expect(panBy(v, 10_000, 0, photo, square).x).toBe(0);
    expect(panBy(v, -20, 0, photo, square).x).toBeCloseTo(v.x - 20);
  });
});

describe('visibleArea', () => {
  it('gives the source pixels used and where they go', () => {
    const v = setPosition(fillView(photo, square), 'x', 0, photo, square);
    const a = visibleArea(v, photo, square);
    expect(a.sx).toBeCloseTo(0);
    expect(a.sy).toBeCloseTo(0);
    expect(a.sw).toBeCloseTo(3000);
    expect(a.sh).toBeCloseTo(3000);
    expect([a.dx, a.dy, a.dw, a.dh].map(Math.round)).toEqual([0, 0, 1080, 1080]);
  });

  it('places a smaller image inside the frame', () => {
    const v = fitView(photo, square);
    const a = visibleArea(v, photo, square);
    expect(a.sw).toBeCloseTo(4000);
    expect(a.dh).toBeCloseTo(810);
    expect(a.dy).toBeCloseTo(135);
  });

  it('detects enlargement', () => {
    const small = { w: 500, h: 400 };
    expect(isUpscaled(fillView(small, square))).toBe(true);
    expect(isUpscaled(fillView(photo, square))).toBe(false);
  });
});

describe('ratioLabel', () => {
  it('reduces simple ratios', () => {
    expect(ratioLabel(1080, 1350, 'en')).toBe('4:5');
    expect(ratioLabel(1080, 1920, 'en')).toBe('9:16');
    expect(ratioLabel(1584, 396, 'en')).toBe('4:1');
    expect(ratioLabel(2560, 1440, 'en')).toBe('16:9');
  });

  it('uses a decimal ratio otherwise, in the page language', () => {
    expect(ratioLabel(1200, 627, 'en')).toBe('1.91:1');
    expect(ratioLabel(1200, 627, 'fr')).toBe('1,91:1');
    expect(ratioLabel(851, 315, 'en')).toBe('2.7:1');
    expect(ratioLabel(500, 1251, 'en')).toBe('1:2.5');
  });
});

describe('clampSide / outputFileName', () => {
  it('clamps custom sizes', () => {
    expect(clampSide(5, 1080)).toBe(16);
    expect(clampSide(99999, 1080)).toBe(6000);
    expect(clampSide(1234.6, 1080)).toBe(1235);
    expect(clampSide(Number.NaN, 1080)).toBe(1080);
  });

  it('names the file after the photo and the format', () => {
    expect(outputFileName('IMG_0042.HEIC', 'instagram-portrait', { w: 1080, h: 1350 }, 'jpg')).toBe('IMG_0042-instagram-portrait-1080x1350.jpg');
    expect(outputFileName('a:b.png', null, { w: 640, h: 480 }, 'png')).toBe('a_b-640x480.png');
    expect(outputFileName('.png', null, { w: 16, h: 16 }, 'png')).toBe('image-16x16.png');
  });
});

describe('presets', () => {
  it('have unique ids and file names, and a valid default', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((p) => p.file)).size).toBe(PRESETS.length);
    expect(presetById(DEFAULT_PRESET)).toBeDefined();
    expect(NETWORKS[0]).toBe('instagram');
  });

  it('keep their guides inside the frame', () => {
    for (const p of PRESETS) {
      const g = p.guide;
      if (g?.kind === 'safe') {
        expect(g.x).toBeGreaterThanOrEqual(0);
        expect(g.x + g.w).toBeLessThanOrEqual(p.w);
        expect(g.y + g.h).toBeLessThanOrEqual(p.h);
        // Rectangle centré.
        expect(g.x * 2 + g.w).toBeCloseTo(p.w);
        expect(g.y * 2 + g.h).toBeCloseTo(p.h);
      }
      if (g?.kind === 'bands') expect(g.top + g.bottom).toBeLessThan(p.h / 2);
      if (g?.kind === 'circle') expect(p.w).toBe(p.h);
    }
  });
});

describe('size table of the page', () => {
  // Le tableau des pages doit suivre exactement les formats de l'outil (même ordre, mêmes noms et tailles).
  for (const locale of ['en', 'fr'] as const) {
    it(`matches the presets (${locale})`, () => {
      const md = readFileSync(`src/content/tools/${locale}/image-resizer.md`, 'utf8');
      const rows = md
        .split(/\r?\n/)
        .filter((l) => /^\| [^-]/.test(l))
        .slice(1)
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
      const expected = PRESETS.map((p) => [
        NETWORK_NAMES[p.network],
        RESIZER_STRINGS[locale][`preset.${p.id}` as keyof (typeof RESIZER_STRINGS)['en']],
        `${p.w} × ${p.h}`,
        ratioLabel(p.w, p.h, locale),
      ]);
      expect(rows).toEqual(expected);
    });
  }
});
