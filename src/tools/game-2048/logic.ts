/**
 * Moteur du 2048. Chaque tuile garde un identifiant d'un coup à l'autre, pour que l'affichage puisse la faire glisser ;
 * une fusion crée une nouvelle tuile et garde la trace des deux tuiles d'origine.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';
export const SIZES = [4, 5, 6] as const;
export type Size = (typeof SIZES)[number];
export const WIN_VALUE = 2048;

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
}

export interface Game {
  size: Size;
  tiles: Tile[];
  score: number;
  nextId: number;
  /** 2048 atteint (le joueur peut continuer après). */
  won: boolean;
  /** Le joueur a choisi de continuer après la victoire. */
  keepPlaying: boolean;
}

export interface MoveResult {
  game: Game;
  moved: boolean;
  gained: number;
  /** Tuiles absorbées par une fusion, avec la case où elles finissent (pour l'animation). */
  absorbed: Tile[];
  /** Tuiles nées d'une fusion. */
  merged: number[];
  spawned: Tile | null;
}

export const isSize = (v: unknown): v is Size => SIZES.includes(v as Size);

export function emptyCells(game: Pick<Game, 'size' | 'tiles'>): [number, number][] {
  const taken = new Set(game.tiles.map((t) => t.row * game.size + t.col));
  const out: [number, number][] = [];
  for (let i = 0; i < game.size * game.size; i++) if (!taken.has(i)) out.push([Math.floor(i / game.size), i % game.size]);
  return out;
}

/** Ajoute une tuile (2 neuf fois sur dix, sinon 4) sur une case vide au hasard. */
export function spawn(game: Game, rand: () => number): Tile | null {
  const cells = emptyCells(game);
  if (cells.length === 0) return null;
  const [row, col] = cells[Math.floor(rand() * cells.length)]!;
  const tile = { id: game.nextId++, value: rand() < 0.9 ? 2 : 4, row, col };
  game.tiles.push(tile);
  return tile;
}

export function newGame(size: Size, rand: () => number): Game {
  const game: Game = { size, tiles: [], score: 0, nextId: 1, won: false, keepPlaying: false };
  spawn(game, rand);
  spawn(game, rand);
  return game;
}

const clone = (g: Game): Game => ({ ...g, tiles: g.tiles.map((t) => ({ ...t })) });

/** Lignes à parcourir pour une direction : chaque ligne va du bord d'arrivée vers le bord opposé. */
function lines(size: number, dir: Direction): [number, number][][] {
  const out: [number, number][][] = [];
  for (let a = 0; a < size; a++) {
    const line: [number, number][] = [];
    for (let b = 0; b < size; b++) {
      if (dir === 'left') line.push([a, b]);
      else if (dir === 'right') line.push([a, size - 1 - b]);
      else if (dir === 'up') line.push([b, a]);
      else line.push([size - 1 - b, a]);
    }
    out.push(line);
  }
  return out;
}

export function move(previous: Game, dir: Direction, rand: () => number): MoveResult {
  const game = clone(previous);
  const at = new Map(game.tiles.map((t) => [t.row * game.size + t.col, t]));
  const result: Tile[] = [];
  const absorbed: Tile[] = [];
  const merged: number[] = [];
  let gained = 0;
  let moved = false;

  for (const line of lines(game.size, dir)) {
    const tiles = line.map(([r, c]) => at.get(r * game.size + c)).filter((t): t is Tile => !!t);
    let slot = 0;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i]!;
      const next = tiles[i + 1];
      const [row, col] = line[slot]!;
      if (next && next.value === tile.value) {
        const value = tile.value * 2;
        const born: Tile = { id: game.nextId++, value, row, col };
        absorbed.push({ ...tile, row, col }, { ...next, row, col });
        result.push(born);
        merged.push(born.id);
        gained += value;
        moved = true;
        i++;
      } else {
        if (tile.row !== row || tile.col !== col) moved = true;
        result.push({ ...tile, row, col });
      }
      slot++;
    }
  }

  if (!moved) return { game: previous, moved: false, gained: 0, absorbed: [], merged: [], spawned: null };
  game.tiles = result;
  game.score += gained;
  if (!game.won && result.some((t) => t.value >= WIN_VALUE)) game.won = true;
  const spawned = spawn(game, rand);
  return { game, moved, gained, absorbed, merged, spawned };
}

/** Plus aucun coup possible : grille pleine et aucune paire voisine identique. */
export function isOver(game: Game): boolean {
  if (emptyCells(game).length > 0) return false;
  const value = new Map(game.tiles.map((t) => [t.row * game.size + t.col, t.value]));
  for (let r = 0; r < game.size; r++) {
    for (let c = 0; c < game.size; c++) {
      const v = value.get(r * game.size + c);
      if (c + 1 < game.size && value.get(r * game.size + c + 1) === v) return false;
      if (r + 1 < game.size && value.get((r + 1) * game.size + c) === v) return false;
    }
  }
  return true;
}

export const bestTile = (game: Game) => Math.max(0, ...game.tiles.map((t) => t.value));

/** Partie relue depuis le stockage, vérifiée (taille, tuiles dans la grille, valeurs puissances de 2). */
export function parseGame(data: unknown): Game | null {
  if (!data || typeof data !== 'object') return null;
  const g = data as Partial<Game>;
  if (!isSize(g.size) || !Array.isArray(g.tiles) || typeof g.score !== 'number' || typeof g.nextId !== 'number') return null;
  const seen = new Set<number>();
  for (const t of g.tiles) {
    if (!t || typeof t !== 'object') return null;
    const { row, col, value, id } = t as Tile;
    const ok = [row, col, value, id].every(Number.isInteger) && row >= 0 && col >= 0 && row < g.size && col < g.size && value >= 2 && (value & (value - 1)) === 0;
    if (!ok || seen.has(row * g.size + col)) return null;
    seen.add(row * g.size + col);
  }
  return { size: g.size, tiles: g.tiles as Tile[], score: g.score, nextId: g.nextId, won: g.won === true, keepPlaying: g.keepPlaying === true };
}
