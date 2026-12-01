/**
 * Styles de texte « Unicode » : chaque lettre est remplacée par un autre caractère Unicode qui lui ressemble
 * (lettres mathématiques, lettres entourées, pleine largeur…). Aucun code n'est écrit en échappement :
 * tout est calculé à partir des points de code, plus lisible et sans risque d'encodage.
 */

export const STYLES = [
  'bold',
  'italic',
  'boldItalic',
  'script',
  'boldScript',
  'fraktur',
  'boldFraktur',
  'doubleStruck',
  'sans',
  'sansBold',
  'sansItalic',
  'sansBoldItalic',
  'monospace',
  'smallCaps',
  'circled',
  'circledNegative',
  'squared',
  'squaredNegative',
  'fullwidth',
  'superscript',
  'upsideDown',
  'strikethrough',
  'underline',
] as const;
export type Style = (typeof STYLES)[number];

const A = 'A'.charCodeAt(0);
const a = 'a'.charCodeAt(0);
const ZERO = '0'.charCodeAt(0);
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

/** Débuts des alphabets mathématiques (A majuscule ; a minuscule = +26) et des chiffres. */
const MATH: Partial<Record<Style, { letters: number; digits?: number }>> = {
  bold: { letters: 0x1d400, digits: 0x1d7ce },
  italic: { letters: 0x1d434 },
  boldItalic: { letters: 0x1d468 },
  script: { letters: 0x1d49c },
  boldScript: { letters: 0x1d4d0 },
  fraktur: { letters: 0x1d504 },
  boldFraktur: { letters: 0x1d56c },
  doubleStruck: { letters: 0x1d538, digits: 0x1d7d8 },
  sans: { letters: 0x1d5a0, digits: 0x1d7e2 },
  sansBold: { letters: 0x1d5d4, digits: 0x1d7ec },
  sansItalic: { letters: 0x1d608 },
  sansBoldItalic: { letters: 0x1d63c },
  monospace: { letters: 0x1d670, digits: 0x1d7f6 },
};

/** Cases vides des alphabets mathématiques : la lettre existe déjà ailleurs dans Unicode (symboles de type lettre). */
const HOLES: Partial<Record<Style, Record<string, number>>> = {
  italic: { h: 0x210e },
  script: { B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134 },
  fraktur: { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 },
  doubleStruck: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 },
};

const SMALL_CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
const SUPERSCRIPT = 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ';
const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const UPSIDE_DOWN_LOWER = 'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz';
const UPSIDE_DOWN_OTHER: Record<string, string> = {
  A: '∀', B: 'ᗺ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό',
  R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '9': '6',
  '.': '˙', ',': "'", "'": ',', '"': '„', '!': '¡', '?': '¿', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '&': '⅋', _: '‾',
};

const fromCp = (cp: number) => String.fromCodePoint(cp);

/** Une lettre ou un chiffre ASCII dans un style donné, ou null si le style n'a pas ce caractère. */
function mapChar(ch: string, style: Style): string | null {
  const code = ch.charCodeAt(0);
  const upper = code >= A && code < A + 26;
  const lower = code >= a && code < a + 26;
  const digit = code >= ZERO && code < ZERO + 10;
  const math = MATH[style];
  if (math) {
    const hole = HOLES[style]?.[ch];
    if (hole) return fromCp(hole);
    if (upper) return fromCp(math.letters + code - A);
    if (lower) return fromCp(math.letters + 26 + code - a);
    if (digit && math.digits) return fromCp(math.digits + code - ZERO);
    return null;
  }
  switch (style) {
    case 'smallCaps':
      return lower ? SMALL_CAPS[code - a]! : upper ? SMALL_CAPS[code - A]! : null;
    case 'circled':
      if (upper) return fromCp(0x24b6 + code - A);
      if (lower) return fromCp(0x24d0 + code - a);
      if (digit) return code === ZERO ? fromCp(0x24ea) : fromCp(0x2460 + code - ZERO - 1);
      return null;
    case 'circledNegative':
      return upper || lower ? fromCp(0x1f150 + (upper ? code - A : code - a)) : null;
    case 'squared':
      return upper || lower ? fromCp(0x1f130 + (upper ? code - A : code - a)) : null;
    case 'squaredNegative':
      return upper || lower ? fromCp(0x1f170 + (upper ? code - A : code - a)) : null;
    case 'fullwidth':
      return code >= 0x21 && code <= 0x7e ? fromCp(0xff01 + code - 0x21) : ch === ' ' ? fromCp(0x3000) : null;
    case 'superscript':
      if (lower || upper) {
        const s = SUPERSCRIPT[(lower ? code - a : code - A)]!;
        return s === LOWER[lower ? code - a : code - A] ? null : s;
      }
      return digit ? SUPERSCRIPT_DIGITS[code - ZERO]! : null;
    default:
      return null;
  }
}

/** Retire l'accent d'une lettre et le rend sous forme de marque combinante, à poser après la lettre stylée. */
function splitAccent(ch: string): [string, string] {
  const parts = ch.normalize('NFD');
  return [parts[0]!, parts.slice(1)];
}

/** Texte dans un style. Les lettres accentuées gardent leur accent ; ce qui n'existe pas dans le style reste tel quel. */
export function stylize(text: string, style: Style): string {
  if (style === 'strikethrough' || style === 'underline') {
    const mark = fromCp(style === 'strikethrough' ? 0x0336 : 0x0332);
    return Array.from(text, (ch) => (/\s/.test(ch) ? ch : ch + mark)).join('');
  }
  if (style === 'upsideDown') {
    return Array.from(text.normalize('NFD').replace(/\p{M}/gu, ''))
      .map((ch) => {
        const code = ch.charCodeAt(0);
        if (code >= a && code < a + 26) return UPSIDE_DOWN_LOWER[code - a]!;
        return UPSIDE_DOWN_OTHER[ch] ?? (code >= A && code < A + 26 ? UPSIDE_DOWN_LOWER[code - A]! : ch);
      })
      .reverse()
      .join('');
  }
  let out = '';
  for (const ch of text) {
    const direct = mapChar(ch, style);
    if (direct) {
      out += direct;
      continue;
    }
    const [base, accent] = splitAccent(ch);
    const styled = accent ? mapChar(base, style) : null;
    out += styled ? styled + accent : ch;
  }
  return out.normalize('NFC');
}

/** Part des lettres et chiffres du texte que le style sait transformer (pour signaler un style partiel, ex. exposant sans « q »). */
export function coverage(text: string, style: Style): number {
  // Toutes les lettres et chiffres comptent (grec, cyrillique…), accents mis à part.
  const letters = Array.from(text.normalize('NFD')).filter((ch) => /[\p{L}\p{N}]/u.test(ch));
  if (letters.length === 0) return 1;
  if (style === 'strikethrough' || style === 'underline' || style === 'upsideDown') return 1;
  return letters.filter((ch) => mapChar(ch, style) !== null).length / letters.length;
}
