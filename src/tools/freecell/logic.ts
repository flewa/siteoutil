/**
 * FreeCell : 8 colonnes, 4 cases libres, 4 fondations. Les donnes suivent la numérotation du FreeCell de Windows
 * (même numéro, mêmes cartes), d'après l'algorithme publié de Microsoft.
 */
import { isRed, parseCard, SUITS, type Card } from '~/lib/cards/cards';

export interface State {
  /** Numéro de donne (1 à 1 000 000). */
  deal: number;
  columns: Card[][];
  cells: (Card | null)[];
  /** Une fondation par enseigne, dans l'ordre de SUITS (trèfle, carreau, cœur, pique). */
  foundations: Card[][];
}

export type PileRef = { kind: 'column'; index: number } | { kind: 'cell'; index: number } | { kind: 'foundation'; index: number };

export const MAX_DEAL = 1_000_000;

/** Générateur de la donne Windows : état × 214013 + 2531011, sur 31 bits, on garde les 15 bits du haut. */
function msRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 214013 + 2531011) % 2 ** 31;
    return Math.floor(state / 65536);
  };
}

/** Donne n° `deal` : cartes distribuées rangée par rangée sur les 8 colonnes. */
export function dealCards(deal: number): State {
  const rnd = msRandom(deal);
  // Cartes numérotées 0 à 51 : valeur = n / 4 (as = 0), enseigne = n % 4 dans l'ordre trèfle, carreau, cœur, pique.
  const deck = Array.from({ length: 52 }, (_, i) => 51 - i);
  for (let i = 0; i < 52; i++) {
    const j = 51 - (rnd() % (52 - i));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const columns: Card[][] = Array.from({ length: 8 }, () => []);
  deck.forEach((n, i) => columns[i % 8]!.push({ rank: Math.floor(n / 4) + 1, suit: SUITS[n % 4]!, faceUp: true }));
  return { deal, columns, cells: [null, null, null, null], foundations: [[], [], [], []] };
}

export const clone = (s: State): State => ({
  deal: s.deal,
  columns: s.columns.map((c) => [...c]),
  cells: [...s.cells],
  foundations: s.foundations.map((f) => [...f]),
});

/** Suite correcte : chaque carte est d'une couleur opposée et d'un rang de moins que la précédente. */
export function isSequence(cards: readonly Card[]): boolean {
  for (let i = 1; i < cards.length; i++) {
    const a = cards[i - 1]!;
    const b = cards[i]!;
    if (b.rank !== a.rank - 1 || isRed(a) === isRed(b)) return false;
  }
  return true;
}

/** Nombre de cartes déplaçables d'un coup (« supermove ») selon les cases libres et colonnes vides restantes. */
export function maxMovable(s: State, toEmptyColumn: boolean): number {
  const freeCells = s.cells.filter((c) => c === null).length;
  const emptyColumns = s.columns.filter((c) => c.length === 0).length - (toEmptyColumn ? 1 : 0);
  return (freeCells + 1) * 2 ** Math.max(0, emptyColumns);
}

/** Cartes prises à partir de `index` (dans une colonne) ou la carte seule (case libre, fondation). */
export function cardsAt(s: State, from: PileRef, index: number): Card[] {
  if (from.kind === 'column') return s.columns[from.index]!.slice(index);
  if (from.kind === 'cell') return s.cells[from.index] ? [s.cells[from.index]!] : [];
  const f = s.foundations[from.index]!;
  return f.length ? [f[f.length - 1]!] : [];
}

/** On peut saisir une carte (et celles posées dessus) si elles forment une suite. */
export function canPick(s: State, from: PileRef, index: number): boolean {
  const cards = cardsAt(s, from, index);
  if (cards.length === 0) return false;
  if (from.kind === 'foundation') return true;
  return isSequence(cards);
}

export function canDrop(s: State, cards: readonly Card[], to: PileRef): boolean {
  const first = cards[0];
  if (!first) return false;
  if (to.kind === 'cell') return cards.length === 1 && s.cells[to.index] === null;
  if (to.kind === 'foundation') {
    if (cards.length !== 1 || first.suit !== SUITS[to.index]) return false;
    const pile = s.foundations[to.index]!;
    return first.rank === pile.length + 1;
  }
  const column = s.columns[to.index]!;
  const top = column[column.length - 1];
  if (cards.length > maxMovable(s, !top)) return false;
  if (!top) return true;
  return top.rank === first.rank + 1 && isRed(top) !== isRed(first);
}

const samePile = (a: PileRef, b: PileRef) => a.kind === b.kind && a.index === b.index;

/** Déplace les cartes si c'est permis ; renvoie le nouvel état, ou null. */
export function move(s: State, from: PileRef, index: number, to: PileRef): State | null {
  if (samePile(from, to) || !canPick(s, from, index)) return null;
  const cards = cardsAt(s, from, index);
  if (!canDrop(s, cards, to)) return null;
  const next = clone(s);
  if (from.kind === 'column') next.columns[from.index]!.splice(index);
  else if (from.kind === 'cell') next.cells[from.index] = null;
  else next.foundations[from.index]!.pop();
  if (to.kind === 'column') next.columns[to.index]!.push(...cards);
  else if (to.kind === 'cell') next.cells[to.index] = cards[0]!;
  else next.foundations[to.index]!.push(cards[0]!);
  return next;
}

/** Fondation de la carte (par enseigne). */
const foundationOf = (c: Card): PileRef => ({ kind: 'foundation', index: SUITS.indexOf(c.suit) });

/**
 * Carte qui peut monter sans risque sur sa fondation : as et 2 toujours, sinon si les deux fondations
 * de couleur opposée ont déjà la valeur juste en dessous (règle « sûre » du FreeCell de Windows).
 */
function isSafe(s: State, c: Card): boolean {
  if (c.rank <= 2) return true;
  const opposite = SUITS.filter((suit) => isRed({ suit }) !== isRed(c));
  return opposite.every((suit) => s.foundations[SUITS.indexOf(suit)]!.length >= c.rank - 1);
}

/** Monte sur les fondations toutes les cartes sûres ; renvoie l'état et le nombre de cartes montées. */
export function autoFoundation(s: State): { state: State; moved: Card[] } {
  let state = s;
  const moved: Card[] = [];
  for (let progress = true; progress; ) {
    progress = false;
    const sources: [PileRef, number][] = [
      ...state.cells.map((_, i): [PileRef, number] => [{ kind: 'cell', index: i }, 0]),
      ...state.columns.map((c, i): [PileRef, number] => [{ kind: 'column', index: i }, c.length - 1]),
    ];
    for (const [from, index] of sources) {
      const card = cardsAt(state, from, index)[0];
      if (!card || cardsAt(state, from, index).length !== 1 || !isSafe(state, card)) continue;
      const next = move(state, from, index, foundationOf(card));
      if (next) {
        state = next;
        moved.push(card);
        progress = true;
      }
    }
  }
  return { state, moved };
}

/** Meilleure destination pour un double-clic : fondation, puis colonne non vide, puis colonne vide, puis case libre. */
export function bestTarget(s: State, from: PileRef, index: number): PileRef | null {
  if (!canPick(s, from, index)) return null;
  const cards = cardsAt(s, from, index);
  const candidates: PileRef[] = [];
  if (cards.length === 1) candidates.push(foundationOf(cards[0]!));
  s.columns.forEach((c, i) => c.length && candidates.push({ kind: 'column', index: i }));
  s.columns.forEach((c, i) => !c.length && candidates.push({ kind: 'column', index: i }));
  if (cards.length === 1 && from.kind === 'column') s.cells.forEach((_, i) => candidates.push({ kind: 'cell', index: i }));
  return candidates.find((to) => !samePile(from, to) && canDrop(s, cards, to)) ?? null;
}

export const isWon = (s: State) => s.foundations.every((f) => f.length === 13);

export function parseState(v: unknown): State | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Partial<State>;
  if (!Number.isInteger(s.deal) || !Array.isArray(s.columns) || s.columns.length !== 8 || !Array.isArray(s.cells) || s.cells.length !== 4 || !Array.isArray(s.foundations) || s.foundations.length !== 4) return null;
  const columns = s.columns.map((c) => (Array.isArray(c) ? c.map(parseCard) : [null]));
  const cells = s.cells.map((c) => (c === null ? null : parseCard(c)));
  const foundations = s.foundations.map((f) => (Array.isArray(f) ? f.map(parseCard) : [null]));
  const all = [...columns.flat(), ...cells.filter((c) => c !== null), ...foundations.flat()];
  if (all.length !== 52 || all.some((c) => c === null) || new Set(all.map((c) => `${c!.rank}${c!.suit}`)).size !== 52) return null;
  if (s.cells.some((c, i) => c !== null && cells[i] === null)) return null;
  return { deal: s.deal!, columns: columns as Card[][], cells, foundations: foundations as Card[][] };
}
