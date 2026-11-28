/** Durées proposées, en secondes. 5 s est la référence des sites de test CPS. */
export const DURATIONS = [1, 5, 10, 30, 60] as const;
export type Duration = (typeof DURATIONS)[number];
export const DEFAULT_DURATION: Duration = 5;

/** Temps pendant lequel la zone ignore les clics après la fin, pour ne pas relancer par erreur. */
export const LOCK_MS = 1000;

/** Plages habituelles (CPS) d'un clic normal à un doigt, par durée. Ordres de grandeur, pas des records. */
export const TYPICAL: Record<Duration, readonly [number, number]> = {
  1: [5, 8],
  5: [4.5, 6.5],
  10: [4.5, 6],
  30: [4, 5.5],
  60: [3.5, 5],
};

export function isDuration(n: unknown): n is Duration {
  return DURATIONS.includes(n as Duration);
}

export interface CpsResult {
  duration: Duration;
  clicks: number;
  cps: number;
  /** Clics compris dans chaque seconde du test. */
  perSecond: number[];
}

/** Une partie : le premier clic lance le chrono, les clics après la fin sont refusés. */
export class CpsRun {
  private start: number | null = null;
  private times: number[] = [];

  constructor(readonly duration: Duration) {}

  get started(): boolean {
    return this.start !== null;
  }

  get clicks(): number {
    return this.times.length;
  }

  private get durationMs(): number {
    return this.duration * 1000;
  }

  /** Compte un clic à l'instant `t` (ms). Renvoie false s'il arrive après la fin. */
  hit(t: number): boolean {
    if (this.start === null) this.start = t;
    const offset = t - this.start;
    if (offset < 0 || offset >= this.durationMs) return false;
    this.times.push(offset);
    return true;
  }

  isOver(now: number): boolean {
    return this.start !== null && now - this.start >= this.durationMs;
  }

  /** Millisecondes restantes (la durée entière tant que rien n'a commencé). */
  remaining(now: number): number {
    if (this.start === null) return this.durationMs;
    return Math.max(0, this.durationMs - (now - this.start));
  }

  /** CPS en direct. Avant 1 s écoulée, divise par 1 s pour éviter des valeurs absurdes au premier clic. */
  liveCps(now: number): number {
    if (this.start === null) return 0;
    const elapsed = Math.min(now - this.start, this.durationMs) / 1000;
    return this.clicks / Math.max(elapsed, 1);
  }

  result(): CpsResult {
    const perSecond = new Array<number>(this.duration).fill(0);
    for (const t of this.times) perSecond[Math.min(Math.floor(t / 1000), this.duration - 1)]! += 1;
    return { duration: this.duration, clicks: this.clicks, cps: this.clicks / this.duration, perSecond };
  }
}

export type Rating = 'below' | 'within' | 'above';

export function rate(duration: Duration, cps: number): Rating {
  const [min, max] = TYPICAL[duration];
  if (cps < min) return 'below';
  if (cps > max) return 'above';
  return 'within';
}

/** Records par durée, tels que stockés dans le navigateur. */
export type Bests = Partial<Record<Duration, number>>;

/** Lit les records stockés en ignorant toute valeur invalide. */
export function parseBests(raw: string | null): Bests {
  const out: Bests = {};
  if (!raw) return out;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return out;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return out;
  for (const [key, value] of Object.entries(data)) {
    const d = Number(key);
    if (isDuration(d) && typeof value === 'number' && Number.isFinite(value) && value > 0) out[d] = value;
  }
  return out;
}

export type BestOutcome = 'first' | 'new' | 'kept';

/** Met à jour le record de la durée. Un résultat à 0 clic ne devient jamais un record. */
export function updateBest(bests: Bests, duration: Duration, cps: number): { bests: Bests; outcome: BestOutcome; best: number | undefined } {
  const previous = bests[duration];
  if (cps <= 0) return { bests, outcome: 'kept', best: previous };
  if (previous === undefined) return { bests: { ...bests, [duration]: cps }, outcome: 'first', best: cps };
  if (cps > previous) return { bests: { ...bests, [duration]: cps }, outcome: 'new', best: cps };
  return { bests, outcome: 'kept', best: previous };
}
