import { boardPoints, findValidPlacements } from './placement';
import { Board, Move, Placement, PlayerSymbols, Point, Turn } from './types';

const DIRECTIONS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 }
];

function indexOf(board: Board, point: Point): number {
  return point.y * board.width + point.x;
}

function distanceMap(board: Board, sources: readonly Point[]): Int32Array {
  const size = board.width * board.height;
  const distances = new Int32Array(size);
  distances.fill(board.width + board.height + 1);
  const queueX = new Int32Array(size);
  const queueY = new Int32Array(size);
  let head = 0;
  let tail = 0;

  for (const source of sources) {
    const index = indexOf(board, source);
    if (distances[index] === 0) continue;
    distances[index] = 0;
    queueX[tail] = source.x;
    queueY[tail] = source.y;
    tail += 1;
  }

  while (head < tail) {
    const x = queueX[head]!;
    const y = queueY[head]!;
    head += 1;
    const nextDistance = distances[y * board.width + x]! + 1;
    for (const direction of DIRECTIONS) {
      const nx = x + direction.x;
      const ny = y + direction.y;
      if (nx < 0 || ny < 0 || nx >= board.width || ny >= board.height) continue;
      const index = ny * board.width + nx;
      if (distances[index]! <= nextDistance) continue;
      distances[index] = nextDistance;
      queueX[tail] = nx;
      queueY[tail] = ny;
      tail += 1;
    }
  }
  return distances;
}

function countOpenEdges(board: Board, placement: Placement): number {
  const unique = new Set<string>();
  for (const point of placement.cells) {
    for (const direction of DIRECTIONS) {
      const x = point.x + direction.x;
      const y = point.y + direction.y;
      if (x < 0 || y < 0 || x >= board.width || y >= board.height) continue;
      if (board.cells[y]![x] === '.') unique.add(`${x},${y}`);
    }
  }
  return unique.size;
}

interface RankedPlacement {
  readonly placement: Placement;
  readonly base: number;
}

function baseScore(
  board: Board,
  placement: Placement,
  opponentDistances: Int32Array,
  ownDistances: Int32Array
): number {
  let nearestOpponent = Number.POSITIVE_INFINITY;
  let totalOpponentDistance = 0;
  let expansion = 0;
  for (const point of placement.cells) {
    const index = indexOf(board, point);
    const opponentDistance = opponentDistances[index]!;
    nearestOpponent = Math.min(nearestOpponent, opponentDistance);
    totalOpponentDistance += opponentDistance;
    expansion += ownDistances[index]!;
  }
  const averageOpponentDistance = totalOpponentDistance / placement.cells.length;
  return -nearestOpponent * 100 - averageOpponentDistance * 3
    + expansion * 6 + countOpenEdges(board, placement) * 2;
}

function territoryGain(
  board: Board,
  placement: Placement,
  ownDistances: Int32Array,
  opponentDistances: Int32Array
): number {
  let gain = 0;
  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      if (board.cells[y]![x] !== '.') continue;
      const index = y * board.width + x;
      const oldDistance = ownDistances[index]!;
      let newDistance = oldDistance;
      for (const source of placement.cells) {
        newDistance = Math.min(newDistance, Math.abs(x - source.x) + Math.abs(y - source.y));
      }
      const opponentDistance = opponentDistances[index]!;
      if (newDistance < oldDistance) {
        if (newDistance < opponentDistance && oldDistance >= opponentDistance) gain += 4;
        else if (newDistance === opponentDistance && oldDistance > opponentDistance) gain += 2;
        else if (newDistance < opponentDistance) gain += 1;
      }
    }
  }
  return gain;
}

function deterministicTieBreak(move: Move): number {
  const mixed = Math.imul(move.x + 101, 73856093) ^ Math.imul(move.y + 211, 19349663);
  return (mixed >>> 0) / 0xffffffff;
}

export function chooseMove(turn: Turn, symbols: PlayerSymbols): Move | undefined {
  const placements = findValidPlacements(turn.board, turn.piece, symbols);
  if (placements.length === 0) return undefined;

  const ownCells = boardPoints(turn.board, symbols.own);
  const opponentCells = boardPoints(turn.board, symbols.opponent);
  const ownDistances = distanceMap(turn.board, ownCells);
  const opponentDistances = distanceMap(turn.board, opponentCells);
  const ranked: RankedPlacement[] = placements.map((placement) => ({
    placement,
    base: baseScore(turn.board, placement, opponentDistances, ownDistances)
  }));
  ranked.sort((left, right) => right.base - left.base);

  // Полный анализ территории дорог на больших картах, поэтому достаточно
  // подробно сравнить лучшие варианты, найденные быстрым геометрическим фильтром.
  const finalists = ranked.slice(0, Math.min(32, ranked.length));
  let best = finalists[0]!;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const candidate of finalists) {
    const score = candidate.base
      + territoryGain(turn.board, candidate.placement, ownDistances, opponentDistances) * 8
      + deterministicTieBreak(candidate.placement) * 0.001;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return { x: best.placement.x, y: best.placement.y };
}
