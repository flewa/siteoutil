export { ACCEPT, MAX_PIXELS, detectFormat, type InputFormat } from '~/lib/image-format';
export { formatBytes } from '~/lib/format-bytes';

export type OutputFormat = 'jpeg' | 'png';

export const OUTPUT_EXT: Record<OutputFormat, string> = { jpeg: 'jpg', png: 'png' };
export const OUTPUT_MIME: Record<OutputFormat, string> = { jpeg: 'image/jpeg', png: 'image/png' };

export const DEFAULT_QUALITY = 90;

/** Nom du fichier converti : même nom, nouvelle extension ; caractères interdits remplacés. */
export function outputName(name: string, format: OutputFormat): string {
  const base = name.replace(/\.[^./\\]+$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'image';
  return `${base}.${OUTPUT_EXT[format]}`;
}

/** Noms uniques pour une archive : « photo.jpg », « photo (2).jpg »… (sans tenir compte de la casse). */
export function uniqueNames(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const key = name.toLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    if (n === 1) return name;
    const dot = name.lastIndexOf('.');
    return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
  });
}

/** Écart de taille en % (négatif = plus léger), arrondi. */
export function sizeChange(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

export function clampQuality(q: number): number {
  return Math.min(100, Math.max(40, Math.round(Number.isFinite(q) ? q : DEFAULT_QUALITY)));
}
