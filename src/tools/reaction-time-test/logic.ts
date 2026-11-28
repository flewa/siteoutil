/** Nombre d'essais d'une série. */
export const ATTEMPTS = 5;

/** Délai aléatoire avant le signal, pour qu'on ne puisse pas l'anticiper. */
export const MIN_DELAY_MS = 2000;
export const MAX_DELAY_MS = 5000;

/** Plage habituelle d'un test en ligne (ms), latence de l'écran et de la souris comprise. */
export const TYPICAL: readonly [number, number] = [200, 300];

/** Temps de pause après la série, pour qu'un clic en retard ne relance pas tout. */
export const LOCK_MS = 800;

/** Délai d'attente pour un tirage `rand` dans [0, 1). */
export function randomDelay(rand: number): number {
  const r = Math.min(Math.max(rand, 0), 1);
  return Math.round(MIN_DELAY_MS + r * (MAX_DELAY_MS - MIN_DELAY_MS));
}

export interface Stats {
  average: number;
  median: number;
  best: number;
  worst: number;
}

/** Statistiques d'une liste de temps (ms), arrondies à la milliseconde. Liste vide : null. */
export function stats(times: readonly number[]): Stats | null {
  if (times.length === 0) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  return {
    average: Math.round(sorted.reduce((s, t) => s + t, 0) / sorted.length),
    median: Math.round(median),
    best: Math.round(sorted[0]!),
    worst: Math.round(sorted[sorted.length - 1]!),
  };
}

export type Rating = 'faster' | 'within' | 'slower';

export function rate(averageMs: number): Rating {
  if (averageMs < TYPICAL[0]) return 'faster';
  if (averageMs > TYPICAL[1]) return 'slower';
  return 'within';
}

/** Lit la meilleure moyenne stockée ; toute valeur invalide est ignorée. */
export function parseBest(raw: string | null): number | undefined {
  if (raw === null) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export type BestOutcome = 'first' | 'new' | 'kept';

/** Une moyenne plus basse est meilleure. */
export function updateBest(previous: number | undefined, average: number): { best: number; outcome: BestOutcome } {
  if (previous === undefined) return { best: average, outcome: 'first' };
  if (average < previous) return { best: average, outcome: 'new' };
  return { best: previous, outcome: 'kept' };
}
