/** Formats d'entrée reconnus par leur signature (les premiers octets), pas par l'extension. */
export type InputFormat = 'jpeg' | 'png' | 'gif' | 'webp' | 'avif' | 'heic' | 'bmp';
export type OutputFormat = 'jpeg' | 'png';

export const OUTPUT_EXT: Record<OutputFormat, string> = { jpeg: 'jpg', png: 'png' };
export const OUTPUT_MIME: Record<OutputFormat, string> = { jpeg: 'image/jpeg', png: 'image/png' };

/** Valeur de l'attribut accept du sélecteur de fichiers. */
export const ACCEPT = '.heic,.heif,.webp,.avif,.png,.jpg,.jpeg,.gif,.bmp,image/heic,image/heif,image/webp,image/avif,image/png,image/jpeg,image/gif,image/bmp';

/** Au-delà, la plupart des navigateurs ne peuvent pas créer le canevas (ou le téléphone manque de mémoire). */
export const MAX_PIXELS = 100_000_000;

export const DEFAULT_QUALITY = 90;

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

/** Marques ISO BMFF (boîte « ftyp ») de l'AVIF et du HEIC. */
const AVIF_BRANDS = new Set(['avif', 'avis']);
const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);

/** Format d'un fichier image d'après ses premiers octets (au moins 32 conseillés), ou null s'il n'est pas reconnu. */
export function detectFormat(bytes: Uint8Array): InputFormat | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === 'PNG') return 'png';
  if (ascii(bytes, 0, 4) === 'GIF8') return 'gif';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return 'webp';
  if (ascii(bytes, 0, 2) === 'BM') return 'bmp';
  if (ascii(bytes, 4, 4) === 'ftyp') {
    const size = (bytes[0]! << 24) | (bytes[1]! << 16) | (bytes[2]! << 8) | bytes[3]!;
    const end = Math.min(size > 0 ? size : bytes.length, bytes.length);
    // Marque principale (octets 8 à 11), puis marques compatibles à partir de l'octet 16.
    const brands = [ascii(bytes, 8, 4)];
    for (let i = 16; i + 4 <= end; i += 4) brands.push(ascii(bytes, i, 4));
    if (brands.some((b) => AVIF_BRANDS.has(b))) return 'avif';
    if (brands.some((b) => HEIC_BRANDS.has(b))) return 'heic';
  }
  return null;
}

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

/** Taille lisible dans la langue de la page : « 850 kB », « 2,4 Mo »… (en ko au minimum, avec une décimale sous 10). */
export function formatBytes(bytes: number, locale: string): string {
  const units = ['kilobyte', 'megabyte', 'gigabyte'] as const;
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[unit],
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

/** Écart de taille en % (négatif = plus léger), arrondi. */
export function sizeChange(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

export function clampQuality(q: number): number {
  return Math.min(100, Math.max(40, Math.round(Number.isFinite(q) ? q : DEFAULT_QUALITY)));
}
