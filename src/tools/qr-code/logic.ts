import { encode } from 'uqr';

export type Ecc = 'L' | 'M' | 'Q' | 'H';

/* ------------------------------------------------------------------ */
/* Contenus                                                            */
/* ------------------------------------------------------------------ */

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** « exemple.com » → « https://exemple.com ». Accepte aussi mailto:, tel:, etc. */
export function normalizeUrl(input: string): Result<string> | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/\s/.test(raw)) return { ok: false, error: 'invalidUrl' };
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const candidate = hasScheme ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (/^https?:$/.test(url.protocol)) {
      const host = url.hostname;
      if (!host.includes('.') && host !== 'localhost') return { ok: false, error: 'invalidUrl' };
    }
    // On garde la saisie telle quelle (pas de « / » ajouté par URL) pour un code le plus court possible.
    return { ok: true, value: candidate };
  } catch {
    return { ok: false, error: 'invalidUrl' };
  }
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Garde le « + » de tête et les chiffres. */
export function cleanPhone(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

/** Échappement des caractères spéciaux du format WIFI: (\ ; , : "). */
export function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';

export function wifiPayload(w: { ssid: string; password: string; security: WifiSecurity; hidden: boolean }): string | null {
  if (!w.ssid) return null;
  let out = `WIFI:T:${w.security};S:${escapeWifi(w.ssid)};`;
  if (w.security !== 'nopass') out += `P:${escapeWifi(w.password)};`;
  if (w.hidden) out += 'H:true;';
  return `${out};`;
}

export function emailPayload(e: { to: string; subject: string; body: string }): string | null {
  const to = e.to.trim();
  if (!isEmail(to)) return null;
  const params = [
    e.subject && `subject=${encodeURIComponent(e.subject)}`,
    e.body && `body=${encodeURIComponent(e.body)}`,
  ].filter(Boolean);
  return `mailto:${to}${params.length ? `?${params.join('&')}` : ''}`;
}

export function smsPayload(s: { phone: string; message: string }): string | null {
  const phone = cleanPhone(s.phone);
  if (phone.replace('+', '').length < 3) return null;
  return s.message ? `SMSTO:${phone}:${s.message}` : `SMSTO:${phone}`;
}

/** Échappement vCard 3.0 : \ , ; et retours à la ligne. */
export function escapeVcard(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

export interface Contact {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  org: string;
  url: string;
}

export function vcardPayload(c: Contact): string | null {
  const f = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.trim()])) as unknown as Contact;
  if (!f.firstName && !f.lastName && !f.phone && !f.email) return null;
  const full = [f.firstName, f.lastName].filter(Boolean).join(' ') || f.org || f.email || f.phone;
  const url = f.url ? normalizeUrl(f.url) : null;
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVcard(f.lastName)};${escapeVcard(f.firstName)};;;`,
    `FN:${escapeVcard(full)}`,
    f.org && `ORG:${escapeVcard(f.org)}`,
    f.phone && `TEL;TYPE=CELL:${cleanPhone(f.phone)}`,
    f.email && `EMAIL:${escapeVcard(f.email)}`,
    url?.ok && `URL:${escapeVcard(url.value)}`,
    'END:VCARD',
  ].filter(Boolean);
  return lines.join('\r\n');
}

/* ------------------------------------------------------------------ */
/* Encodage                                                            */
/* ------------------------------------------------------------------ */

/** Capacité maximale en octets (mode octet, version 40). */
export const CAPACITY_BYTES: Record<Ecc, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export type Matrix = boolean[][];

export type EncodeResult = { ok: true; matrix: Matrix; version: number } | { ok: false; error: 'tooLong'; over: number };

/** Matrice sans marge : la marge (zone de silence) est ajoutée au rendu. */
export function encodeMatrix(payload: string, ecc: Ecc): EncodeResult {
  try {
    const qr = encode(payload, { ecc, border: 0 });
    return { ok: true, matrix: qr.data, version: qr.version };
  } catch {
    return { ok: false, error: 'tooLong', over: Math.max(1, utf8Length(payload) - CAPACITY_BYTES[ecc]) };
  }
}

/** Part du côté du code occupée par le logo. Avec la correction H (30 %), 22 % du côté ≈ 5 % de la surface. */
export const LOGO_RATIO = 0.22;

/** Éteint les modules sous le logo (+1 module de marge) pour qu'il reste net. */
export function clearLogoArea(matrix: Matrix, ratio = LOGO_RATIO): Matrix {
  const n = matrix.length;
  const side = Math.ceil(n * ratio) + 2;
  const start = Math.floor((n - side) / 2);
  return matrix.map((row, y) =>
    row.map((on, x) => (y >= start && y < start + side && x >= start && x < start + side ? false : on)),
  );
}

/** Tracé SVG : une ligne horizontale par suite de modules allumés (fichier compact). */
export function matrixToPath(matrix: Matrix, offset: number): string {
  const parts: string[] = [];
  matrix.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x++;
      parts.push(`M${start + offset} ${y + offset}h${x - start}v1h${start - x}z`);
    }
  });
  return parts.join('');
}

export interface RenderOptions {
  fg: string;
  bg: string;
  /** Marge en modules (4 recommandé par la norme). */
  margin: number;
  logo?: { href: string } | null;
}

export function renderSvg(matrix: Matrix, o: RenderOptions, title?: string): string {
  const n = matrix.length;
  const total = n + o.margin * 2;
  const body = o.logo ? clearLogoArea(matrix) : matrix;
  const path = matrixToPath(body, o.margin);
  let logo = '';
  if (o.logo) {
    const size = n * LOGO_RATIO;
    const pos = (total - size) / 2;
    logo = `<image href="${escapeXml(o.logo.href)}" x="${pos}" y="${pos}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  const titleTag = title ? `<title>${escapeXml(title)}</title>` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    titleTag +
    `<rect width="${total}" height="${total}" fill="${o.bg}"/>` +
    `<path fill="${o.fg}" d="${path}"/>` +
    logo +
    `</svg>`
  );
}

export function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
}

/* ------------------------------------------------------------------ */
/* Couleurs                                                            */
/* ------------------------------------------------------------------ */

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export type ColorWarning = 'inverted' | 'lowContrast' | null;

/** Les lecteurs attendent un code foncé sur fond clair, bien contrasté. */
export function colorWarning(fg: string, bg: string): ColorWarning {
  if (luminance(fg) > luminance(bg)) return 'inverted';
  if (contrastRatio(fg, bg) < 4) return 'lowContrast';
  return null;
}
