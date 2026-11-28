/** Couleurs du test et réparateur de pixel bloqué, sans DOM (testables). */

export const TEST_COLORS = [
  { id: 'black', hex: '#000000' },
  { id: 'white', hex: '#ffffff' },
  { id: 'red', hex: '#ff0000' },
  { id: 'green', hex: '#00ff00' },
  { id: 'blue', hex: '#0000ff' },
  { id: 'cyan', hex: '#00ffff' },
  { id: 'magenta', hex: '#ff00ff' },
  { id: 'yellow', hex: '#ffff00' },
  { id: 'gray', hex: '#808080' },
] as const;

export type ColorId = (typeof TEST_COLORS)[number]['id'];

/** Couleur suivante ou précédente, en boucle. */
export function stepColor(index: number, delta: 1 | -1, count = TEST_COLORS.length): number {
  return (index + delta + count) % count;
}

/** Couleurs du réparateur : chaque sous-pixel passe de tout éteint à tout allumé. */
export const FIXER_COLORS = ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000'] as const;

/**
 * Côté du carré du réparateur, en px CSS. WCAG 2.3.1 tolère les flashs sur une surface de moins de
 * 341 × 256 px (sur un écran de 1024 × 768 vu à distance normale) : 64 × 64 px reste très en dessous.
 */
export const FIXER_SIZE = 64;

/** Garde le carré entièrement dans l'écran. */
export function clampSquare(x: number, y: number, size: number, width: number, height: number): { x: number; y: number } {
  return {
    x: Math.round(Math.min(Math.max(0, x), Math.max(0, width - size))),
    y: Math.round(Math.min(Math.max(0, y), Math.max(0, height - size))),
  };
}

/** Déplacement au clavier : 10 px, ou 1 px avec Maj pour viser un pixel précis. */
export function arrowDelta(key: string, fine: boolean): { dx: number; dy: number } | null {
  const step = fine ? 1 : 10;
  switch (key) {
    case 'ArrowLeft':
      return { dx: -step, dy: 0 };
    case 'ArrowRight':
      return { dx: step, dy: 0 };
    case 'ArrowUp':
      return { dx: 0, dy: -step };
    case 'ArrowDown':
      return { dx: 0, dy: step };
    default:
      return null;
  }
}
