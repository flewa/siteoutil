import { describe, expect, it } from 'vitest';
import { FIXER_SIZE, TEST_COLORS, arrowDelta, clampSquare, stepColor } from './logic';

describe('couleurs du test', () => {
  it('passe à la suivante et revient au début', () => {
    expect(stepColor(0, 1)).toBe(1);
    expect(stepColor(TEST_COLORS.length - 1, 1)).toBe(0);
    expect(stepColor(0, -1)).toBe(TEST_COLORS.length - 1);
  });

  it('commence par le noir et le blanc, les plus utiles', () => {
    expect(TEST_COLORS.slice(0, 2).map((c) => c.id)).toEqual(['black', 'white']);
  });
});

describe('réparateur', () => {
  it('reste sous le seuil de flash WCAG 2.3.1 (341 × 256 px)', () => {
    expect(FIXER_SIZE * FIXER_SIZE).toBeLessThan(341 * 256 * 0.25);
  });

  it('garde le carré dans l’écran', () => {
    expect(clampSquare(-20, -5, 64, 800, 600)).toEqual({ x: 0, y: 0 });
    expect(clampSquare(790, 590, 64, 800, 600)).toEqual({ x: 736, y: 536 });
    expect(clampSquare(100.4, 200.6, 64, 800, 600)).toEqual({ x: 100, y: 201 });
  });

  it('déplace de 10 px, ou 1 px avec Maj', () => {
    expect(arrowDelta('ArrowLeft', false)).toEqual({ dx: -10, dy: 0 });
    expect(arrowDelta('ArrowDown', true)).toEqual({ dx: 0, dy: 1 });
    expect(arrowDelta('Enter', false)).toBeNull();
  });
});
