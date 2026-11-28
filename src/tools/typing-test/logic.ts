/** Durées proposées (secondes). */
export const DURATIONS = [15, 30, 60, 120] as const;
export type Duration = (typeof DURATIONS)[number];
export const DEFAULT_DURATION: Duration = 60;

export function isDuration(n: unknown): n is Duration {
  return DURATIONS.includes(n as Duration);
}

/** Un « mot » standard de dactylographie : 5 caractères, espace compris. */
export const CHARS_PER_WORD = 5;

/** Repères pour situer un résultat (MPM nets). */
export const BANDS = [
  { min: 0, key: 'beginner' },
  { min: 30, key: 'average' },
  { min: 50, key: 'good' },
  { min: 70, key: 'fast' },
  { min: 100, key: 'expert' },
] as const;
export type Band = (typeof BANDS)[number]['key'];

export function band(wpm: number): Band {
  let key: Band = 'beginner';
  for (const b of BANDS) if (wpm >= b.min) key = b.key;
  return key;
}

/**
 * Forme comparable d'un texte : composition Unicode unique (une touche morte et une touche accentuée
 * donnent le même « é »), et sans les accents si l'utilisateur les rend facultatifs.
 */
export function fold(text: string, ignoreAccents: boolean): string {
  const nfc = text.normalize('NFC');
  if (!ignoreAccents) return nfc;
  return nfc.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

/** Caractères d'un texte (un emoji ou une lettre accentuée composée = un caractère). */
const chars = (s: string) => [...s.normalize('NFC')];

export type CharState = 'correct' | 'wrong' | 'extra';

/** État de chaque caractère tapé pour un mot attendu, et lettres encore à taper. */
export function compareWord(expected: string, typed: string, ignoreAccents: boolean): { states: CharState[]; remaining: number } {
  const e = chars(expected);
  const t = chars(typed);
  const states = t.map((c, i): CharState => {
    if (i >= e.length) return 'extra';
    return fold(c, ignoreAccents) === fold(e[i]!, ignoreAccents) ? 'correct' : 'wrong';
  });
  return { states, remaining: Math.max(0, e.length - t.length) };
}

export function sameWord(expected: string, typed: string, ignoreAccents: boolean): boolean {
  return fold(expected, ignoreAccents) === fold(typed, ignoreAccents);
}

/** Le caractère tapé en position `index` du mot est-il juste ? (sert au calcul de la précision, frappe par frappe) */
export function isRightChar(expected: string, typed: string, index: number, ignoreAccents: boolean): boolean {
  const e = chars(expected)[index];
  const t = chars(typed)[index];
  return e !== undefined && t !== undefined && fold(e, ignoreAccents) === fold(t, ignoreAccents);
}

export interface TypedWord {
  expected: string;
  typed: string;
}

export interface TypingStats {
  /** Mots par minute nets : seuls les mots justes (et leur espace) comptent. */
  wpm: number;
  /** Mots par minute bruts : tout ce qui a été tapé. */
  raw: number;
  /** Caractères par minute nets. */
  cpm: number;
  /** Précision en % : frappes justes / frappes, les fautes corrigées comprises. */
  accuracy: number;
  correctWords: number;
  wrongWords: TypedWord[];
}

/**
 * Statistiques d'un test.
 * - `done` : mots validés (Espace) ; `current` : mot en cours, compté s'il est juste jusqu'ici.
 * - `keystrokes` / `wrongKeystrokes` : frappes de caractères, et celles qui étaient fausses au moment de la frappe.
 */
export function computeStats(
  done: readonly TypedWord[],
  current: TypedWord | null,
  elapsedMs: number,
  keystrokes: number,
  wrongKeystrokes: number,
  ignoreAccents: boolean,
): TypingStats {
  const minutes = Math.max(elapsedMs, 1) / 60000;
  let goodChars = 0;
  let typedChars = 0;
  const wrongWords: TypedWord[] = [];
  for (const w of done) {
    const len = chars(w.typed).length;
    typedChars += len + 1;
    if (sameWord(w.expected, w.typed, ignoreAccents)) goodChars += chars(w.expected).length + 1;
    else wrongWords.push(w);
  }
  if (current && current.typed) {
    typedChars += chars(current.typed).length;
    const { states } = compareWord(current.expected, current.typed, ignoreAccents);
    if (states.every((s) => s === 'correct')) goodChars += states.length;
  }
  const accuracy = keystrokes === 0 ? 100 : Math.round(((keystrokes - wrongKeystrokes) / keystrokes) * 100);
  return {
    wpm: Math.round(goodChars / CHARS_PER_WORD / minutes),
    raw: Math.round(typedChars / CHARS_PER_WORD / minutes),
    cpm: Math.round(goodChars / minutes),
    accuracy: Math.max(0, Math.min(100, accuracy)),
    correctWords: done.length - wrongWords.length,
    wrongWords,
  };
}

/**
 * Mots utilisables : avec les accents facultatifs, on écarte ceux qui contiennent « ß », qui n'a pas d'équivalent
 * lettre pour lettre sur un clavier qui ne l'a pas (« ss » compte 2 caractères).
 */
export function usableWords(list: readonly string[], ignoreAccents: boolean): readonly string[] {
  return ignoreAccents ? list.filter((w) => !w.includes('ß')) : list;
}

/** Suite de mots tirés au hasard dans `list`, sans deux fois le même mot à la suite. */
export function pickWords(list: readonly string[], count: number, random: () => number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let w = list[Math.floor(random() * list.length)]!;
    if (list.length > 1 && w === out[out.length - 1]) w = list[(list.indexOf(w) + 1) % list.length]!;
    out.push(w);
  }
  return out;
}

/** Records (MPM nets) par langue et durée, ex. « fr-60 ». */
export type Bests = Record<string, number>;

export function parseBests(raw: string | null): Bests {
  const out: Bests = {};
  if (!raw) return out;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return out;
    for (const [k, v] of Object.entries(data)) {
      if (/^[a-z]{2}-\d{2,3}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) out[k] = v;
    }
  } catch {
    /* valeur illisible : ignorée */
  }
  return out;
}
