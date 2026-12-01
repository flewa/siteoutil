/**
 * Cartes à jouer communes aux solitaires (FreeCell, Spider) : valeurs, couleurs, noms parlés et symboles.
 */

export const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'] as const;
export type Suit = (typeof SUITS)[number];

export interface Card {
  /** 1 = as … 13 = roi. */
  rank: number;
  suit: Suit;
  faceUp: boolean;
}

export const SUIT_SYMBOL: Record<Suit, string> = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' };
export const isRed = (c: Pick<Card, 'suit'>) => c.suit === 'diamonds' || c.suit === 'hearts';

const RANK_LABEL = {
  en: ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
  fr: ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'],
} as const;
const RANK_NAME = {
  en: ['', 'Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'],
  fr: ['', 'As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi'],
} as const;
const SUIT_NAME = {
  en: { clubs: 'clubs', diamonds: 'diamonds', hearts: 'hearts', spades: 'spades' },
  fr: { clubs: 'trèfle', diamonds: 'carreau', hearts: 'cœur', spades: 'pique' },
} as const;

export type Lang = 'en' | 'fr';

/** Coin de la carte : « Q », « 10 », « D » (dame en français). */
export const rankLabel = (rank: number, lang: Lang) => RANK_LABEL[lang][rank]!;

/** Nom parlé : « Queen of hearts », « Dame de cœur », « 7 de pique ». */
export function cardName(card: Pick<Card, 'rank' | 'suit'>, lang: Lang): string {
  return lang === 'fr' ? `${RANK_NAME.fr[card.rank]} de ${SUIT_NAME.fr[card.suit]}` : `${RANK_NAME.en[card.rank]} of ${SUIT_NAME.en[card.suit]}`;
}

export const cardKey = (c: Pick<Card, 'rank' | 'suit'>) => `${c.rank}${c.suit[0]}`;

/** Mélange de Fisher-Yates avec un générateur fourni (reproductible en test). */
export function shuffle<T>(list: T[], rand: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/** Relecture prudente d'une carte enregistrée. */
export function parseCard(v: unknown): Card | null {
  if (!v || typeof v !== 'object') return null;
  const c = v as Partial<Card>;
  if (!Number.isInteger(c.rank) || c.rank! < 1 || c.rank! > 13 || !SUITS.includes(c.suit as Suit)) return null;
  return { rank: c.rank!, suit: c.suit as Suit, faceUp: c.faceUp !== false };
}
