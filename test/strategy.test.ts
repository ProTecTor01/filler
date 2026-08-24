import assert from 'node:assert/strict';
import test from 'node:test';
import { symbolsForPlayer } from '../src/parser';
import { validatePlacement } from '../src/placement';
import { chooseMove } from '../src/strategy';
import { Turn } from '../src/types';

test('стратегия всегда выбирает допустимый ход', () => {
  const turn: Turn = {
    board: {
      width: 7,
      height: 5,
      cells: ['.......', '.@.....', '.......', '.....$.', '.......']
    },
    piece: {
      width: 3,
      height: 2,
      cells: ['.##', '##.'],
      occupied: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
    }
  };
  const symbols = symbolsForPlayer(1);
  const move = chooseMove(turn, symbols);
  assert.notEqual(move, undefined);
  assert.notEqual(validatePlacement(turn.board, turn.piece, move!, symbols), undefined);
});

test('если допустимых размещений нет, стратегия сообщает об этом', () => {
  const turn: Turn = {
    board: { width: 2, height: 2, cells: ['@$', '$$'] },
    piece: { width: 2, height: 1, cells: ['##'], occupied: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }
  };
  assert.equal(chooseMove(turn, symbolsForPlayer(1)), undefined);
});

test('логика корректно работает за второго игрока', () => {
  const turn: Turn = {
    board: { width: 4, height: 3, cells: ['@...', '...$', '....'] },
    piece: { width: 1, height: 2, cells: ['#', '#'], occupied: [{ x: 0, y: 0 }, { x: 0, y: 1 }] }
  };
  const symbols = symbolsForPlayer(2);
  const move = chooseMove(turn, symbols);
  assert.notEqual(move, undefined);
  assert.notEqual(validatePlacement(turn.board, turn.piece, move!, symbols), undefined);
});
