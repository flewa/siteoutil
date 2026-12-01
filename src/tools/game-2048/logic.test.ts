import { describe, expect, it } from 'vitest';
import { seeded } from '~/lib/random';
import { isOver, move, newGame, parseGame, type Game, type Tile } from './logic';

/** Grille écrite ligne par ligne (0 = vide). */
function game(rows: number[][], score = 0): Game {
  const tiles: Tile[] = [];
  let id = 1;
  rows.forEach((r, row) => r.forEach((value, col) => value && tiles.push({ id: id++, value, row, col })));
  return { size: rows.length as Game['size'], tiles, score, nextId: id, won: false, keepPlaying: false };
}

function grid(g: Game): number[][] {
  const out = Array.from({ length: g.size }, () => new Array(g.size).fill(0));
  for (const t of g.tiles) out[t.row]![t.col] = t.value;
  return out;
}

/** Hasard qui ne place rien d'intéressant : on retire la tuile ajoutée pour comparer les grilles. */
const withoutSpawn = (r: ReturnType<typeof move>) => ({ ...r.game, tiles: r.game.tiles.filter((t) => t.id !== r.spawned?.id) });

describe('move', () => {
  it('slides and merges each pair once, towards the edge', () => {
    const r = move(game([[2, 2, 2, 2], [4, 0, 4, 8], [2, 2, 4, 4], [0, 0, 0, 2]]), 'left', seeded(1));
    expect(grid(withoutSpawn(r))).toEqual([
      [4, 4, 0, 0],
      [8, 8, 0, 0],
      [4, 8, 0, 0],
      [2, 0, 0, 0],
    ]);
    expect(r.gained).toBe(4 + 4 + 8 + 4 + 8);
    expect(r.game.score).toBe(28);
    expect(r.merged).toHaveLength(5);
    expect(r.absorbed).toHaveLength(10);
  });

  it('merges from the edge it moves to', () => {
    const r = move(game([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'right', seeded(1));
    expect(grid(withoutSpawn(r))[0]).toEqual([0, 0, 2, 4]);
  });

  it('works up and down', () => {
    const start = game([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 0]]);
    expect(grid(withoutSpawn(move(start, 'up', seeded(1)))).map((r) => r[0])).toEqual([4, 8, 0, 0]);
    expect(grid(withoutSpawn(move(start, 'down', seeded(1)))).map((r) => r[0])).toEqual([0, 0, 4, 8]);
  });

  it('does nothing, and adds no tile, when nothing can move', () => {
    const start = game([[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const r = move(start, 'left', seeded(1));
    expect(r.moved).toBe(false);
    expect(r.game).toBe(start);
    expect(r.spawned).toBeNull();
  });

  it('adds one tile after a move and keeps tile ids for sliding', () => {
    const start = game([[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const r = move(start, 'left', seeded(3));
    expect(r.game.tiles).toHaveLength(2);
    expect(r.game.tiles.find((t) => t.id === 1)).toMatchObject({ row: 0, col: 0, value: 2 });
    expect([2, 4]).toContain(r.spawned!.value);
  });

  it('wins on 2048', () => {
    const r = move(game([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left', seeded(1));
    expect(r.game.won).toBe(true);
  });
});

describe('newGame and isOver', () => {
  it('starts with two tiles', () => {
    for (const size of [4, 5, 6] as const) {
      const g = newGame(size, seeded(size));
      expect(g.tiles).toHaveLength(2);
      expect(g.tiles.every((t) => t.value === 2 || t.value === 4)).toBe(true);
    }
  });

  it('detects the end only when no move is left', () => {
    expect(isOver(game([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]))).toBe(true);
    expect(isOver(game([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]]))).toBe(false);
    expect(isOver(game([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]]))).toBe(false);
  });
});

describe('parseGame', () => {
  it('accepts a saved game and rejects broken ones', () => {
    const g = game([[2, 0, 0, 0], [0, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 2048]]);
    expect(parseGame(JSON.parse(JSON.stringify(g)))).toEqual(g);
    expect(parseGame({ ...g, size: 7 })).toBeNull();
    expect(parseGame({ ...g, tiles: [{ id: 1, value: 3, row: 0, col: 0 }] })).toBeNull();
    expect(parseGame({ ...g, tiles: [{ id: 1, value: 2, row: 0, col: 4 }] })).toBeNull();
    expect(parseGame({ ...g, tiles: [{ id: 1, value: 2, row: 0, col: 0 }, { id: 2, value: 2, row: 0, col: 0 }] })).toBeNull();
    expect(parseGame('nope')).toBeNull();
  });
});
