import { describe, expect, it } from 'vitest';
import { cardName, type Card } from '~/lib/cards/cards';
import { autoFoundation, bestTarget, canDrop, dealCards, isSequence, isWon, maxMovable, move, parseState, type State } from './logic';

const short = (c: Card) => `${'A23456789TJQK'[c.rank - 1]}${c.suit[0]!.toUpperCase()}`;

/** État vide, puis cartes posées à la main. */
function empty(): State {
  return { deal: 0, columns: Array.from({ length: 8 }, () => []), cells: [null, null, null, null], foundations: [[], [], [], []] };
}
const c = (rank: number, suit: Card['suit']): Card => ({ rank, suit, faceUp: true });

describe('Windows deals', () => {
  it('deal #1 matches the original FreeCell', () => {
    const s = dealCards(1);
    const firstRow = s.columns.map((col) => short(col[0]!));
    expect(firstRow.join(' ')).toBe('JD 2D 9H JC 5D 7H 7C 5H');
    expect(s.columns.map((col) => col.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);
  });

  it('deal #617 matches the original FreeCell', () => {
    const s = dealCards(617);
    expect(s.columns.map((col) => short(col[0]!)).join(' ')).toBe('7D AD 5C 3S 5S 8C 2D AH');
  });

  it('always uses the 52 cards once', () => {
    for (const n of [1, 2, 11982, 999999]) {
      const all = dealCards(n).columns.flat().map(short);
      expect(new Set(all).size).toBe(52);
    }
  });
});

describe('rules', () => {
  it('recognises alternating descending sequences', () => {
    expect(isSequence([c(9, 'spades'), c(8, 'hearts'), c(7, 'clubs')])).toBe(true);
    expect(isSequence([c(9, 'spades'), c(8, 'clubs')])).toBe(false);
    expect(isSequence([c(9, 'spades'), c(7, 'hearts')])).toBe(false);
  });

  it('limits supermoves by free cells and empty columns', () => {
    const s = empty();
    s.columns.forEach((col, i) => i > 0 && col.push(c(13, 'spades')));
    expect(maxMovable(s, false)).toBe(5 * 2);
    expect(maxMovable(s, true)).toBe(5);
    s.cells = [c(1, 'clubs'), c(2, 'clubs'), null, null];
    expect(maxMovable(s, true)).toBe(3);
  });

  it('accepts foundations in order and tableau moves by colour and rank', () => {
    const s = empty();
    expect(canDrop(s, [c(1, 'hearts')], { kind: 'foundation', index: 2 })).toBe(true);
    expect(canDrop(s, [c(2, 'hearts')], { kind: 'foundation', index: 2 })).toBe(false);
    expect(canDrop(s, [c(1, 'hearts')], { kind: 'foundation', index: 0 })).toBe(false);
    s.columns[0]!.push(c(9, 'spades'));
    expect(canDrop(s, [c(8, 'hearts')], { kind: 'column', index: 0 })).toBe(true);
    expect(canDrop(s, [c(8, 'clubs')], { kind: 'column', index: 0 })).toBe(false);
    expect(canDrop(s, [c(5, 'clubs')], { kind: 'column', index: 1 })).toBe(true);
  });

  it('moves cards and refuses illegal moves', () => {
    const s = empty();
    s.columns[0]!.push(c(9, 'spades'), c(8, 'hearts'));
    s.columns[1]!.push(c(10, 'diamonds'));
    const next = move(s, { kind: 'column', index: 0 }, 0, { kind: 'column', index: 1 })!;
    expect(next.columns[1]!.map(short)).toEqual(['TD', '9S', '8H']);
    expect(next.columns[0]).toEqual([]);
    expect(move(s, { kind: 'column', index: 1 }, 0, { kind: 'column', index: 0 })).toBeNull();
  });
});

describe('automatic moves', () => {
  it('sends aces and twos up, and keeps a card that may still be needed', () => {
    const s = empty();
    s.columns[0]!.push(c(3, 'hearts'), c(1, 'clubs'));
    s.columns[1]!.push(c(2, 'clubs'));
    s.foundations[2] = [c(1, 'hearts'), c(2, 'hearts')];
    const { state, moved } = autoFoundation(s);
    expect(moved.map(short)).toEqual(['AC', '2C']);
    // Le 3 de cœur reste : un 2 noir pourrait encore vouloir s'y poser.
    expect(state.columns[0]!.map(short)).toEqual(['3H']);
  });

  it('suggests the best target for a double-click', () => {
    const s = empty();
    s.columns[0]!.push(c(5, 'hearts'), c(1, 'spades'));
    s.columns[1]!.push(c(6, 'clubs'));
    expect(bestTarget(s, { kind: 'column', index: 0 }, 1)).toEqual({ kind: 'foundation', index: 3 });
    expect(bestTarget(s, { kind: 'column', index: 0 }, 0)).toBeNull(); // 5♥ sous l'as : pas une suite
  });

  it('detects a won game', () => {
    const s = empty();
    s.foundations = (['clubs', 'diamonds', 'hearts', 'spades'] as const).map((suit) => Array.from({ length: 13 }, (_, r) => c(r + 1, suit)));
    expect(isWon(s)).toBe(true);
  });
});

describe('saved games', () => {
  it('reads back a game and rejects a broken one', () => {
    const s = dealCards(5);
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s);
    const broken = JSON.parse(JSON.stringify(s));
    broken.columns[0].pop();
    expect(parseState(broken)).toBeNull();
    expect(cardName(c(12, 'hearts'), 'fr')).toBe('Dame de cœur');
  });
});
