/** Manette : marque, libellés des boutons, mesure de dérive. Sans DOM (testable). */

export type Family = 'xbox' | 'playstation' | 'nintendo' | 'generic';

/** Devine la marque à partir de Gamepad.id (nom + identifiants USB vendeur). */
export function detectFamily(id: string): Family {
  const s = id.toLowerCase();
  // Xbox d'abord : « Xbox Wireless Controller » contient le nom de la manette PS4 (« Wireless Controller »).
  if (/045e|xbox|xinput/.test(s)) return 'xbox';
  if (/054c|dualsense|dualshock|playstation|wireless controller/.test(s)) return 'playstation';
  if (/057e|nintendo|pro controller|joy-con/.test(s)) return 'nintendo';
  return 'generic';
}

/** Libellés des 17 boutons de la disposition « standard » du W3C (+ pavé tactile PlayStation). */
const LABELS: Record<Family, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'],
  playstation: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Touchpad'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', 'Home', 'Capture'],
  generic: ['1', '2', '3', '4', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'],
};

export function buttonLabel(family: Family, index: number): string {
  return LABELS[family][index] ?? `B${index}`;
}

/** Nombre de boutons de la disposition standard pour cette marque (le pavé tactile PS en plus). */
export function standardButtonCount(family: Family, reported: number): number {
  return Math.min(reported, LABELS[family].length);
}

export interface Point {
  x: number;
  y: number;
}

export type DriftLevel = 'none' | 'slight' | 'noticeable' | 'severe';

export interface DriftResult {
  /** Écart maximal au centre, de 0 à 1 (1 = bord du joystick). */
  max: number;
  level: DriftLevel;
  /** Zone morte conseillée, en % (arrondie, 2 points de marge). */
  deadzone: number;
}

/**
 * Mesure la dérive d'un joystick lâché : plus grand écart au centre pendant l'enregistrement.
 * Seuils usuels : < 5 % imperceptible, < 10 % léger, < 20 % net, au-delà fort.
 */
export function measureDrift(samples: readonly Point[]): DriftResult {
  const max = samples.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.y)), 0);
  const level: DriftLevel = max < 0.05 ? 'none' : max < 0.1 ? 'slight' : max < 0.2 ? 'noticeable' : 'severe';
  const deadzone = Math.min(100, Math.ceil(max * 100) + 2);
  return { max, level, deadzone };
}

/** Garde les points dans le cercle du joystick (certaines manettes renvoient des diagonales > 1). */
export function clampToCircle(p: Point): Point {
  const r = Math.hypot(p.x, p.y);
  return r > 1 ? { x: p.x / r, y: p.y / r } : p;
}
