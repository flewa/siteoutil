/** Mesure du niveau sonore et verdict, sans dépendance au navigateur (testable). */

/** Niveau plancher affiché (dBFS) : en dessous, la barre est vide. */
export const FLOOR_DB = -60;

/** Niveau efficace (RMS) d'un bloc d'échantillons, en dBFS (0 = maximum numérique). */
export function rmsDb(samples: ArrayLike<number>): number {
  if (samples.length === 0) return -Infinity;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!;
  const rms = Math.sqrt(sum / samples.length);
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

/** Crête d'un bloc, en dBFS. */
export function peakDb(samples: ArrayLike<number>): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]!));
  return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
}

/** Position dans la barre de niveau, de 0 à 100. */
export function levelPercent(db: number, floor = FLOOR_DB): number {
  if (!Number.isFinite(db)) return 0;
  return Math.round(Math.min(100, Math.max(0, ((db - floor) / -floor) * 100)));
}

export type Verdict = 'waiting' | 'silent' | 'quiet' | 'good' | 'clipping';

/** Seuils (dBFS) : une voix à un bras du micro donne en général entre −35 et −12 dB RMS. */
export const SILENT_DB = -70;
export const QUIET_DB = -42;
/** Une crête au-dessus de −0,5 dBFS est considérée comme saturée. */
export const CLIP_DB = -0.5;

interface Sample {
  t: number;
  rms: number;
  clipped: boolean;
}

/**
 * Garde les dernières secondes de mesures et en tire un verdict stable :
 * on juge sur le niveau le plus fort de la fenêtre (la voix), pas sur les silences entre les mots.
 */
export class LevelMonitor {
  private samples: Sample[] = [];

  constructor(private readonly windowMs = 3000) {}

  push(rms: number, peak: number, t: number): void {
    this.samples.push({ t, rms, clipped: peak >= CLIP_DB });
    const from = t - this.windowMs;
    while (this.samples.length && this.samples[0]!.t < from) this.samples.shift();
  }

  /** Niveau le plus fort de la fenêtre. */
  maxDb(): number {
    return this.samples.reduce((m, s) => Math.max(m, s.rms), -Infinity);
  }

  verdict(): Verdict {
    if (this.samples.length < 5) return 'waiting';
    // Quelques blocs saturés suffisent : un seul peut venir d'un choc sur le micro.
    if (this.samples.filter((s) => s.clipped).length >= 3) return 'clipping';
    const max = this.maxDb();
    if (max < SILENT_DB) return 'silent';
    if (max < QUIET_DB) return 'quiet';
    return 'good';
  }

  reset(): void {
    this.samples = [];
  }
}

export type MicError = 'denied' | 'nodevice' | 'busy' | 'unknown';

/** Traduit l'erreur de getUserMedia en cas que l'on sait expliquer à l'utilisateur. */
export function micErrorKind(error: unknown): MicError {
  const name = (error as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'nodevice';
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy';
  return 'unknown';
}

/** Premier format d'enregistrement pris en charge (Safari ne sait pas faire de WebM). */
export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(isSupported);
}
