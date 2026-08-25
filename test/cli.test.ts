import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import type { SpawnSyncReturns } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { parseTurn, ProtocolParser, symbolsForPlayer } from '../src/parser';
import { validatePlacement } from '../src/placement';

const INPUT = `$$$ exec p1 : [./filler]
Anfield 5 4:
    01234
000 .....
001 ..@..
002 .....
003 ...$.
Piece 2 1:
OO
`;

const SECOND_TURN = `Anfield 5 4:
    01234
000 .....
001 ..@..
002 .....
003 ...$.
Piece 1 2:
O
O
`;

function runCli(input: string): SpawnSyncReturns<string> {
  const cliPath = join(process.cwd(), 'dist', 'src', 'cli.js');
  return spawnSync(process.execPath, [cliPath], {
    input,
    encoding: 'utf8',
    timeout: 2_000
  });
}

test('CLI читает stdin и печатает единственную валидную строку X Y', () => {
  const result = runCli(INPUT);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^-?\d+ -?\d+\n$/);
  const [x, y] = result.stdout.trim().split(/\s+/).map(Number);
  const parsed = parseTurn(INPUT);
  assert.notEqual(
    validatePlacement(parsed.turn.board, parsed.turn.piece, { x: x!, y: y! }, symbolsForPlayer(1)),
    undefined
  );
});

test('CLI обрабатывает несколько последовательных ходов в одном процессе', () => {
  const input = INPUT + SECOND_TURN;
  const result = runCli(input);
  assert.equal(result.status, 0, result.stderr);
  const outputLines = result.stdout.trim().split('\n');
  assert.equal(outputLines.length, 2);

  const parser = new ProtocolParser();
  const turns = input.split('\n').flatMap((line) => parser.push(line) ?? []);
  assert.equal(turns.length, 2);
  outputLines.forEach((line, index) => {
    assert.match(line, /^-?\d+ -?\d+$/);
    const [x, y] = line.split(' ').map(Number);
    const turn = turns[index]!;
    assert.notEqual(
      validatePlacement(turn.board, turn.piece, { x: x!, y: y! }, symbolsForPlayer(1)),
      undefined
    );
  });
});

test('CLI возвращает 0 0 и успешный код, когда допустимого хода нет', () => {
  const blocked = `$$$ exec p1 : [./filler]
Anfield 2 2:
  01
00 @$
01 $$
Piece 2 1:
OO
`;
  const result = runCli(blocked);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '0 0\n');
});

test('CLI завершает процесс с ошибкой и не печатает ход при повреждённом вводе', () => {
  const damaged = `$$$ exec p1 : [./filler]
Anfield 3 2:
  012
000 .@.
Piece 1 2:
O
`;
  const result = runCli(damaged);
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Ошибка протокола/);
});
