import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';

test('игрок проходит настоящий матч в официальном game_engine', {
  skip: process.platform !== 'linux'
}, () => {
  const root = process.cwd();
  const engine = join(root, 'docker_image', 'linux_game_engine');
  const player = join(root, 'filler');
  const opponent = join(root, 'docker_image', 'linux_robots', 'wall_e');
  const map = join(root, 'docker_image', 'maps', 'map00');
  const result = spawnSync(engine, [
    '-f', map,
    '-p1', player,
    '-p2', opponent,
    '-s', '4101',
    '-q'
  ], {
    cwd: root,
    encoding: 'utf8',
    timeout: 30_000
  });

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /invalid|timeout|segfault|error/i);
  const playerScore = /Player1.*?:\s*(\d+)/.exec(result.stdout);
  const opponentScore = /Player2.*?:\s*(\d+)/.exec(result.stdout);
  assert.notEqual(playerScore, null, result.stdout);
  assert.notEqual(opponentScore, null, result.stdout);
  assert.ok(Number(playerScore![1]) > Number(opponentScore![1]), result.stdout);
});
