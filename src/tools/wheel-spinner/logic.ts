/** Nombre maximal d'éléments sur la roue (au-delà, les parts deviennent illisibles et le dessin lent). */
export const MAX_ENTRIES = 500;
/** Longueur maximale d'un élément affiché sur la roue (le texte complet reste dans la liste et le résultat). */
export const MAX_LABEL = 40;
/** Durée de la rotation et nombre de tours complets avant l'arrêt. */
export const SPIN_MS = 4500;
export const SPIN_TURNS = 5;

/** Un élément par ligne, espaces retirés, lignes vides ignorées. */
export function parseEntries(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MAX_ENTRIES);
}

/** Entier uniforme dans [0, n) à partir d'une source 32 bits, sans biais de modulo (rejet). */
export function randomInt(n: number, uint32: () => number): number {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n doit être un entier ≥ 1');
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  for (;;) {
    const x = uint32() >>> 0;
    if (x < limit) return x % n;
  }
}

/** Source aléatoire cryptographique du navigateur. */
export function cryptoUint32(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

/** Réel uniforme dans [0, 1). */
export function randomUnit(uint32: () => number): number {
  return (uint32() >>> 0) / 0x1_0000_0000;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Élément sous le pointeur (en haut) pour une roue tournée de `rotation` degrés dans le sens horaire.
 * La part i occupe [i × 360/n, (i + 1) × 360/n[ en partant du haut, dans le sens horaire.
 */
export function indexAt(rotation: number, n: number): number {
  const seg = 360 / n;
  const angle = mod(-rotation, 360);
  return Math.min(Math.floor(angle / seg), n - 1);
}

/**
 * Rotation finale (degrés, toujours plus grande que `current`) qui amène la part `index` sous le pointeur,
 * à la position `offset` ∈ [0, 1) de la part, après `turns` tours complets.
 */
export function targetRotation(current: number, index: number, n: number, offset: number, turns = SPIN_TURNS): number {
  const seg = 360 / n;
  const wanted = mod(-(index + offset) * seg, 360);
  return current - mod(current, 360) + turns * 360 + wanted;
}

/** Décélération : rapide au départ, lente à la fin. */
export function easeOut(t: number): number {
  const x = Math.min(Math.max(t, 0), 1);
  return 1 - (1 - x) ** 4;
}

/** Mélange de Fisher-Yates (nouvelle liste). */
export function shuffle<T>(list: readonly T[], uint32: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, uint32);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Tri alphabétique dans la langue de la page, nombres dans l'ordre naturel (2 avant 10). */
export function sortEntries(list: readonly string[], locale: string): string[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  return [...list].sort(collator.compare);
}

/** Retire la première occurrence de `entry`. */
export function removeOnce(list: readonly string[], entry: string): string[] {
  const i = list.indexOf(entry);
  return i === -1 ? [...list] : [...list.slice(0, i), ...list.slice(i + 1)];
}

/** Couleurs des parts et du texte posé dessus (contraste ≥ 4.5:1 vérifié dans les tests). */
export const PALETTE: readonly { fill: string; text: string }[] = [
  { fill: '#2a47d4', text: '#ffffff' },
  { fill: '#f2b705', text: '#161a23' },
  { fill: '#0b7568', text: '#ffffff' },
  { fill: '#c43d12', text: '#ffffff' },
  { fill: '#8fa3ff', text: '#161a23' },
  { fill: '#6b3fd0', text: '#ffffff' },
  { fill: '#7fd88a', text: '#161a23' },
  { fill: '#a2337a', text: '#ffffff' },
];

/** Couleur de la part i : deux parts voisines (y compris la dernière et la première) n'ont jamais la même. */
export function colorIndex(i: number, n: number): number {
  const p = PALETTE.length;
  if (n > 1 && i === n - 1 && (n - 1) % p === 0) return 2 % p;
  return i % p;
}

/** Raccourcit un libellé trop long pour la roue. */
export function shortLabel(entry: string, max = MAX_LABEL): string {
  const chars = [...entry];
  return chars.length <= max ? entry : `${chars.slice(0, max - 1).join('')}…`;
}
