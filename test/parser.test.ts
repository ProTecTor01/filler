import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePlayer, parseTurn, ProtocolParser } from '../src/parser';

const SAMPLE = `$$$ exec p1 : [robots/bender]
Anfield 5 4:
    01234
000 .....
001 ..@..
002 .....
003 ...$.
Piece 4 2:
.OO.
..O.
`;

test('парсер определяет номер игрока', () => {
  assert.equal(parsePlayer('$$$ exec p2 : [./filler]'), 2);
  assert.throws(() => parsePlayer('player 2'));
});

test('парсер преобразует поле и фигуру во внутренние структуры', () => {
  const { player, turn } = parseTurn(SAMPLE);
  assert.equal(player, 1);
  assert.deepEqual(turn.board, {
    width: 5,
    height: 4,
    cells: ['.....', '..@..', '.....', '...$.']
  });
  assert.equal(turn.piece.width, 4);
  assert.equal(turn.piece.height, 2);
  assert.deepEqual(turn.piece.occupied, [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }]);
});

test('потоковый парсер возвращает ход только после последней строки фигуры', () => {
  const parser = new ProtocolParser();
  const lines = SAMPLE.trimEnd().split('\n');
  for (const line of lines.slice(0, -1)) {
    assert.equal(parser.push(line), undefined);
  }
  assert.notEqual(parser.push(lines.at(-1)!), undefined);
  assert.doesNotThrow(() => parser.finish());
});

test('парсер обнаруживает незавершённый ввод при закрытии потока', () => {
  const parser = new ProtocolParser();
  parser.push('$$$ exec p1 : [./filler]');
  parser.push('Anfield 3 2:');
  parser.push('000 .@.');
  assert.throws(() => parser.finish(), /фигуры/);
});

test('поддерживается альтернативное имя поля Plateau', () => {
  const input = SAMPLE.replace('Anfield', 'Plateau');
  assert.equal(parseTurn(input).turn.board.width, 5);
});
