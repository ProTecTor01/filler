import { Board, Move, Piece, Placement, PlayerSymbols, Point } from './types';

function cellAt(board: Board, point: Point): string | undefined {
  return board.cells[point.y]?.[point.x];
}

export function validatePlacement(
  board: Board,
  piece: Piece,
  move: Move,
  symbols: PlayerSymbols
): Placement | undefined {
  let ownOverlaps = 0;
  const cells: Point[] = [];

  for (const offset of piece.occupied) {
    const point = { x: move.x + offset.x, y: move.y + offset.y };
    if (point.x < 0 || point.y < 0 || point.x >= board.width || point.y >= board.height) {
      return undefined;
    }

    const boardCell = cellAt(board, point);
    if (boardCell === undefined || symbols.opponent.has(boardCell)) {
      return undefined;
    }
    if (symbols.own.has(boardCell)) {
      ownOverlaps += 1;
      if (ownOverlaps > 1) {
        return undefined;
      }
    }
    cells.push(point);
  }

  return ownOverlaps === 1 ? { ...move, cells } : undefined;
}

function collectCells(board: Board, symbols: ReadonlySet<string>): Point[] {
  const result: Point[] = [];
  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      if (symbols.has(board.cells[y]![x]!)) {
        result.push({ x, y });
      }
    }
  }
  return result;
}

export function findValidPlacements(
  board: Board,
  piece: Piece,
  symbols: PlayerSymbols
): Placement[] {
  const ownCells = collectCells(board, symbols.own);
  const seen = new Set<string>();
  const placements: Placement[] = [];

  for (const own of ownCells) {
    for (const offset of piece.occupied) {
      const move = { x: own.x - offset.x, y: own.y - offset.y };
      const key = `${move.x},${move.y}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const placement = validatePlacement(board, piece, move, symbols);
      if (placement !== undefined) {
        placements.push(placement);
      }
    }
  }
  return placements;
}

export function formatMove(move: Move | undefined): string {
  return move === undefined ? '0 0\n' : `${move.x} ${move.y}\n`;
}

export function boardPoints(board: Board, symbols: ReadonlySet<string>): Point[] {
  return collectCells(board, symbols);
}
