/** Mesures de la webcam, sans DOM (testables). */

export type Quality = '720' | '1080' | '2160';

/** Contraintes demandées à la caméra : « ideal » laisse la caméra donner ce qu'elle peut. */
export function qualityConstraints(q: Quality): { width: { ideal: number }; height: { ideal: number } } {
  const height = Number(q);
  return { width: { ideal: Math.round((height * 16) / 9) }, height: { ideal: height } };
}

/** « 1920 × 1080 (Full HD) ». Le nom courant aide ceux qui ne lisent pas les pixels. */
export function describeResolution(width: number, height: number): { size: string; name: string | null } {
  const size = `${width} × ${height}`;
  const short = Math.min(width, height);
  const name = short >= 2160 ? '4K' : short >= 1440 ? '1440p' : short >= 1080 ? 'Full HD' : short >= 720 ? 'HD' : short >= 480 ? 'SD' : null;
  return { size, name };
}

/** Compte les images reçues sur la dernière seconde. */
export class FrameCounter {
  private times: number[] = [];

  frame(t: number): void {
    this.times.push(t);
    while (this.times.length && this.times[0]! < t - 1000) this.times.shift();
  }

  /** Images par seconde, arrondies. 0 tant qu'on n'a pas une demi-seconde de mesures. */
  fps(): number {
    if (this.times.length < 2) return 0;
    const span = this.times[this.times.length - 1]! - this.times[0]!;
    if (span < 500) return 0;
    return Math.round(((this.times.length - 1) * 1000) / span);
  }

  reset(): void {
    this.times = [];
  }
}

export interface LumaStats {
  /** Luminosité moyenne, de 0 (noir) à 255 (blanc). */
  mean: number;
  /** Part des pixels « brûlés » (presque blancs), de 0 à 1. */
  clipped: number;
}

/** Luminosité d'une image RGBA (pondération Rec. 709). */
export function lumaStats(rgba: ArrayLike<number>): LumaStats {
  let sum = 0;
  let clipped = 0;
  const n = Math.floor(rgba.length / 4);
  if (n === 0) return { mean: 0, clipped: 0 };
  for (let i = 0; i < n; i++) {
    const y = 0.2126 * rgba[i * 4]! + 0.7152 * rgba[i * 4 + 1]! + 0.0722 * rgba[i * 4 + 2]!;
    sum += y;
    if (y >= 250) clipped++;
  }
  return { mean: sum / n, clipped: clipped / n };
}

export type Lighting = 'dark' | 'dim' | 'good' | 'bright';

/** Verdict d'éclairage. Seuils choisis sur des images de visio typiques. */
export function lightingVerdict(s: LumaStats): Lighting {
  if (s.clipped > 0.25 || s.mean > 210) return 'bright';
  if (s.mean < 40) return 'dark';
  if (s.mean < 80) return 'dim';
  return 'good';
}
