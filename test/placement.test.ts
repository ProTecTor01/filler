import assert from 'node:assert/strict';
import test from 'node:test';
import { symbolsForPlayer } from '../src/parser';
import { findValidPlacements, formatMove, validatePlacement } from '../src/placement';
import { Board, Piece } from '../src/types';

const board: Board = {
  width: 5,
  height: 4,
  cells: ['.....', '.@@..', '...$.', '.....']
};
const piece: Piece = {
  width: 2,
  height: 2,
  cells: ['##', '.#'],
  occupied: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]
};
const playerOne = symbolsForPlayer(1);

test('разрешено ровно одно пересечение со своей территорией', () => {
  assert.notEqual(validatePlacement(board, piece, { x: 0, y: 0 }, playerOne), undefined);
});

test('размещение без пересечения со своей территорией запрещено', () => {
  assert.equal(validatePlacement(board, piece, { x: 3, y: 0 }, playerOne), undefined);
});

test('два пересечения со своей территорией запрещены', () => {
  assert.equal(validatePlacement(board, piece, { x: 1, y: 1 }, playerOne), undefined);
});

test('пересечение с противником запрещено', () => {
  assert.equal(validatePlacement(board, piece, { x: 2, y: 1 }, playerOne), undefined);
});

test('занятые клетки фигуры не могут выходить за границы', () => {
  assert.equal(validatePlacement(board, piece, { x: -1, y: 0 }, playerOne), undefined);
  assert.equal(validatePlacement(board, piece, { x: 0, y: -1 }, playerOne), undefined);
  assert.equal(validatePlacement(board, piece, { x: 4, y: 0 }, playerOne), undefined);
  assert.equal(validatePlacement(board, piece, { x: 0, y: 3 }, playerOne), undefined);
});

test('учитываются строчные символы последнего хода обоих игроков', () => {
  const recentBoard: Board = {
    width: 4,
    height: 3,
    cells: ['....', '.a..', '..s.']
  };
  const singleCell: Piece = {
    width: 1,
    height: 1,
    cells: ['#'],
    occupied: [{ x: 0, y: 0 }]
  };

  assert.notEqual(validatePlacement(recentBoard, singleCell, { x: 1, y: 1 }, symbolsForPlayer(1)), undefined);
  assert.notEqual(validatePlacement(recentBoard, singleCell, { x: 2, y: 2 }, symbolsForPlayer(2)), undefined);
  assert.equal(validatePlacement(recentBoard, singleCell, { x: 2, y: 2 }, symbolsForPlayer(1)), undefined);
});

test('поиск возвращает только валидные уникальные позиции', () => {
  const placements = findValidPlacements(board, piece, playerOne);
  assert.ok(placements.length > 0);
  assert.equal(new Set(placements.map(({ x, y }) => `${x},${y}`)).size, placements.length);
  assert.ok(placements.every(({ x, y }) => validatePlacement(board, piece, { x, y }, playerOne) !== undefined));
});

test('координаты форматируются строго как X Y и перевод строки', () => {
  assert.equal(formatMove({ x: 7, y: 2 }), '7 2\n');
  assert.equal(formatMove(undefined), '0 0\n');
});
