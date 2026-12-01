/**
 * Notes, touches et chansons du piano. Les notes sont des numéros MIDI : 60 = do du milieu (C4 en notation
 * internationale, do 3 en notation française), 69 = la 440 Hz.
 */

export const MIN_MIDI = 24; // C1
export const MAX_MIDI = 96; // C7

export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const BLACK = new Set([1, 3, 6, 8, 10]);
export const isBlack = (midi: number) => BLACK.has(((midi % 12) + 12) % 12);

const NAMES = {
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
  fr: ['do', 'do♯', 'ré', 'ré♯', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'la♯', 'si'],
} as const;
const SPOKEN = {
  en: ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'],
  fr: ['do', 'do dièse', 'ré', 'ré dièse', 'mi', 'fa', 'fa dièse', 'sol', 'sol dièse', 'la', 'la dièse', 'si'],
} as const;

type Lang = 'en' | 'fr';

/**
 * Numéro d'octave : notation internationale en anglais (C4 = do du milieu),
 * notation française en français (do 3 = do du milieu).
 */
export const octaveOf = (midi: number, lang: Lang) => Math.floor(midi / 12) - (lang === 'fr' ? 2 : 1);

/** Nom court sans octave, pour l'étiquette d'une touche : « C », « do♯ ». */
export const shortName = (midi: number, lang: Lang) => NAMES[lang][midi % 12]!;

/** Nom complet affiché : « C4 », « do 3 ». */
export function noteName(midi: number, lang: Lang): string {
  const name = NAMES[lang][midi % 12]!;
  return lang === 'fr' ? `${name} ${octaveOf(midi, lang)}` : `${name}${octaveOf(midi, lang)}`;
}

/** Nom pour les lecteurs d'écran : « C sharp 4 », « do dièse 3 ». */
export const spokenName = (midi: number, lang: Lang) => `${SPOKEN[lang][midi % 12]} ${octaveOf(midi, lang)}`;

/** Les n touches blanches à partir de `firstWhite` (inclus), et les noires entre elles. */
export function keysFrom(firstWhite: number, whiteCount: number): number[] {
  const keys: number[] = [];
  let whites = 0;
  for (let m = firstWhite; m <= MAX_MIDI && whites < whiteCount; m++) {
    if (!isBlack(m)) whites++;
    keys.push(m);
  }
  // Une noire juste après la dernière blanche dépasserait : on la retire.
  while (keys.length && isBlack(keys[keys.length - 1]!)) keys.pop();
  return keys;
}

/** Touche blanche voisine (dir = ±1) d'une touche blanche. */
export function stepWhite(midi: number, dir: 1 | -1): number {
  let m = midi + dir;
  while (isBlack(m)) m += dir;
  return m;
}

/**
 * Clavier d'ordinateur, par position physique (KeyboardEvent.code) : la rangée du milieu joue les blanches,
 * celle du dessus les noires, comme sur un piano. Valeur = demi-tons au-dessus du do de base.
 */
export const KEY_OFFSETS: Readonly<Record<string, number>> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11,
  KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17,
};

/** Lettres affichées par défaut selon la langue de la page, si le navigateur ne donne pas la disposition réelle. */
export const FALLBACK_LABELS: Record<Lang, Readonly<Record<string, string>>> = {
  en: { KeyA: 'A', KeyW: 'W', KeyS: 'S', KeyE: 'E', KeyD: 'D', KeyF: 'F', KeyT: 'T', KeyG: 'G', KeyY: 'Y', KeyH: 'H', KeyU: 'U', KeyJ: 'J', KeyK: 'K', KeyO: 'O', KeyL: 'L', KeyP: 'P', Semicolon: ';', Quote: "'" },
  fr: { KeyA: 'Q', KeyW: 'Z', KeyS: 'S', KeyE: 'E', KeyD: 'D', KeyF: 'F', KeyT: 'T', KeyG: 'G', KeyY: 'Y', KeyH: 'H', KeyU: 'U', KeyJ: 'J', KeyK: 'K', KeyO: 'O', KeyL: 'L', KeyP: 'P', Semicolon: 'M', Quote: 'Ù' },
};

/* ---------------- Chansons (airs du domaine public) ---------------- */

export const SONGS = ['twinkle', 'frereJacques', 'auClair', 'odeToJoy', 'happyBirthday', 'jingleBells'] as const;
export type Song = (typeof SONGS)[number];

const N: Record<string, number> = { G3: 55, A3: 57, B3: 59, C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, C5: 72, D5: 74 };
const seq = (text: string) => text.trim().split(/\s+/).map((t) => N[t]!);

export const SONG_NOTES: Record<Song, readonly number[]> = {
  twinkle: seq('C C G G A A G  F F E E D D C  G G F F E E D  G G F F E E D  C C G G A A G  F F E E D D C'),
  frereJacques: seq('C D E C  C D E C  E F G  E F G  G A G F E C  G A G F E C  C G3 C  C G3 C'),
  auClair: seq('C C C D E D C E D D C  C C C D E D C E D D C  D D D D A3 A3 D C B3 A3 G3  C C C D E D C E D D C'),
  odeToJoy: seq('E E F G G F E D C C D E E D D  E E F G G F E D C C D E D C C  D D E C D E F E C D E F E D C D G3  E E F G G F E D C C D E D C C'),
  happyBirthday: seq('G3 G3 A3 G3 C B3  G3 G3 A3 G3 D C  G3 G3 G E C B3 A3  F F E C D C'),
  jingleBells: seq('E E E  E E E  E G C D E  F F F F F E E E E D D E D G  E E E  E E E  E G C D E  F F F F F E E E G G F D C'),
};
