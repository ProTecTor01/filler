import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { parseTurn, symbolsForPlayer } from '../src/parser';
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

test('CLI читает stdin и печатает единственную валидную строку X Y', () => {
  const cliPath = join(process.cwd(), 'dist', 'src', 'cli.js');
  const result = spawnSync(process.execPath, [cliPath], {
    input: INPUT,
    encoding: 'utf8',
    timeout: 2_000
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^-?\d+ -?\d+\n$/);
  const [x, y] = result.stdout.trim().split(/\s+/).map(Number);
  const parsed = parseTurn(INPUT);
  assert.notEqual(
    validatePlacement(parsed.turn.board, parsed.turn.piece, { x: x!, y: y! }, symbolsForPlayer(1)),
    undefined
  );
});
