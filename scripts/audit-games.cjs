'use strict';

const { spawnSync } = require('node:child_process');
const { join } = require('node:path');

const root = join(__dirname, '..');
const engine = join(root, 'game_engine');
const player = join(root, 'solution', 'filler');
const cases = [
  { map: 'map00', opponent: 'wall_e', firstSeed: 4101 },
  { map: 'map01', opponent: 'h2_d2', firstSeed: 4201 },
  { map: 'map02', opponent: 'bender', firstSeed: 4301 },
  { map: 'map01', opponent: 'terminator', firstSeed: 4401 }
];
let failedSeries = 0;
let engineErrors = 0;
let totalWins = 0;

for (const auditCase of cases) {
  let wins = 0;
  process.stdout.write(`\n${auditCase.map} против ${auditCase.opponent}\n`);
  for (let run = 0; run < 5; run += 1) {
    const seed = auditCase.firstSeed + run;
    const playerIsFirst = run % 2 === 0;
    const opponent = join(root, 'robots', auditCase.opponent);
    const args = [
      '-f', join(root, 'maps', auditCase.map),
      '-p1', playerIsFirst ? player : opponent,
      '-p2', playerIsFirst ? opponent : player,
      '-s', String(seed),
      '-q'
    ];
    const result = spawnSync(engine, args, { encoding: 'utf8', timeout: 120_000 });
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    const firstScore = /Player1.*?:\s*(\d+)/.exec(output);
    const secondScore = /Player2.*?:\s*(\d+)/.exec(output);
    const runtimeFailure = /invalid|timeout|segfault|unexpected error/i.test(output);
    if (result.status !== 0 || firstScore === null || secondScore === null || runtimeFailure) {
      engineErrors += 1;
      process.stderr.write(`seed=${seed}: ERROR\n${output}\n`);
      continue;
    }
    const playerScore = Number(playerIsFirst ? firstScore[1] : secondScore[1]);
    const opponentScore = Number(playerIsFirst ? secondScore[1] : firstScore[1]);
    const won = playerScore > opponentScore;
    if (won) wins += 1;
    process.stdout.write(
      `seed=${seed} ${playerIsFirst ? 'p1' : 'p2'}: ${playerScore}:${opponentScore} ${won ? 'WIN' : 'LOSS'}\n`
    );
  }
  totalWins += wins;
  process.stdout.write(`Итого: ${wins}/5 побед\n`);
  if (wins < 4) failedSeries += 1;
}

if (engineErrors > 0 || failedSeries > 0) {
  process.stderr.write(
    `\nАудит не пройден: ошибок движка — ${engineErrors}, серий ниже порога 4/5 — ${failedSeries}\n`
  );
  process.exit(1);
}
process.stdout.write(`\nАудит пройден: ${totalWins}/20 побед, каждая серия не ниже 4/5.\n`);
