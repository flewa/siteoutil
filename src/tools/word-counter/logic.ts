/**
 * Comptages d'un texte. Les « caractères » sont des graphèmes, ce que l'œil voit comme un caractère :
 * un emoji drapeau ou une famille comptent 1, comme sur la plupart des réseaux.
 */

/** Vitesse de lecture silencieuse d'un adulte et vitesse de parole (présentation), en mots par minute. */
export const READING_WPM = 230;
export const SPEAKING_WPM = 140;

const graphemeSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

export function graphemes(text: string): string[] {
  return graphemeSegmenter ? Array.from(graphemeSegmenter.segment(text), (s) => s.segment) : Array.from(text);
}

const HAS_ALNUM = /[\p{L}\p{N}]/u;

/**
 * Mots comme les compte un traitement de texte : suites de caractères séparées par des espaces et contenant au moins
 * une lettre ou un chiffre. « l'arbre », « arc-en-ciel » et « 2026 » font 1 mot ; un tiret isolé n'en est pas un.
 */
export function countWords(text: string): number {
  let n = 0;
  for (const token of text.split(/\s+/)) if (HAS_ALNUM.test(token)) n++;
  return n;
}

/** Phrases : morceaux terminés par . ! ? ou … (ou la fin du texte) qui contiennent une lettre ou un chiffre. */
export function countSentences(text: string): number {
  return text.split(/(?<=[.!?…])\s+|\n\s*\n/).filter((s) => HAS_ALNUM.test(s)).length;
}

/** Paragraphes : lignes non vides, comme dans un traitement de texte. */
export function countParagraphs(text: string): number {
  return text.split(/\n/).filter((l) => l.trim() !== '').length;
}

export function countHashtags(text: string): number {
  return (text.match(/(?:^|[^\p{L}\p{N}_&#])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu) ?? []).length;
}

export interface Stats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  /** Secondes, arrondies. */
  readingSeconds: number;
  speakingSeconds: number;
}

export function stats(text: string): Stats {
  const chars = graphemes(text);
  const words = countWords(text);
  return {
    words,
    characters: chars.length,
    charactersNoSpaces: chars.filter((c) => !/^\s+$/.test(c)).length,
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    readingSeconds: Math.round((words / READING_WPM) * 60),
    speakingSeconds: Math.round((words / SPEAKING_WPM) * 60),
  };
}

/* ---------------- X (Twitter) : comptage pondéré ---------------- */

/** Plages de poids 1 de twitter-text (v3) ; tout le reste pèse 2. */
const X_LIGHT: readonly [number, number][] = [
  [0, 4351],
  [8192, 8205],
  [8208, 8223],
  [8242, 8247],
];
export const X_URL_WEIGHT = 23;

/** Liens tels que X les reconnaît le plus souvent : avec protocole, avec www., ou domaine nu courant. */
const URL = /\b(?:https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|net|org|fr|io|co|uk|de|be|ch|ca|app|dev|info|eu|me|ly|gl)\b(?:\/[^\s]*)?)/gi;
/** Emoji au sens de X : pictogrammes, drapeaux (paires d'indicateurs régionaux) et touches « 1️⃣ ». */
const PICTOGRAPHIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;

/** Longueur d'une publication telle que X la compte (limite 280). */
export function xLength(text: string): number {
  const normalized = text.normalize('NFC');
  let total = 0;
  let rest = normalized;
  rest = rest.replace(URL, () => {
    total += X_URL_WEIGHT;
    return '';
  });
  for (const g of graphemes(rest)) {
    if (PICTOGRAPHIC.test(g)) {
      total += 2;
      continue;
    }
    for (const ch of g) {
      const cp = ch.codePointAt(0)!;
      total += X_LIGHT.some(([a, b]) => cp >= a && cp <= b) ? 1 : 2;
    }
  }
  return total;
}

/* ---------------- SMS ---------------- */

const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXTENDED = '^{}\\[~]|€\f';
const BASIC = new Set(GSM_BASIC);
const EXTENDED = new Set(GSM_EXTENDED);

export interface SmsInfo {
  /** 'gsm' : alphabet GSM 7 bits ; 'unicode' : un caractère au moins n'y est pas (emoji, œ, ç…). */
  encoding: 'gsm' | 'unicode';
  /** Unités comptées (septets ou unités UTF-16). */
  length: number;
  /** Limite d'un SMS seul : 160 ou 70. */
  single: number;
  /** Place par message quand le texte est découpé : 153 ou 67. */
  perPart: number;
  messages: number;
}

export function smsInfo(text: string): SmsInfo {
  let septets = 0;
  let gsm = true;
  for (const ch of text) {
    if (BASIC.has(ch)) septets += 1;
    else if (EXTENDED.has(ch)) septets += 2;
    else {
      gsm = false;
      break;
    }
  }
  const length = gsm ? septets : text.length;
  const single = gsm ? 160 : 70;
  const perPart = gsm ? 153 : 67;
  const messages = length === 0 ? 0 : length <= single ? 1 : Math.ceil(length / perPart);
  return { encoding: gsm ? 'gsm' : 'unicode', length, single, perPart, messages };
}
