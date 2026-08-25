import * as readline from 'node:readline';
import { ProtocolParser, symbolsForPlayer } from './parser';
import { formatMove } from './placement';
import { chooseMove } from './strategy';
import { visualize } from './visualizer';

export function run(): void {
  const parser = new ProtocolParser();
  let turnNumber = 0;
  let failed = false;
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  const fail = (error: unknown): void => {
    if (failed) return;
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Ошибка протокола: ${message}\n`);
    process.exitCode = 1;
    lines.close();
    process.stdin.pause();
  };

  lines.on('line', (line: string) => {
    if (failed) return;
    try {
      const turn = parser.push(line);
      if (turn === undefined) return;
      if (parser.player === undefined) throw new Error('Номер игрока не получен');
      const symbols = symbolsForPlayer(parser.player);
      turnNumber += 1;
      visualize(turn.board, symbols, turnNumber);
      process.stdout.write(formatMove(chooseMove(turn, symbols)));
    } catch (error: unknown) {
      fail(error);
    }
  });

  lines.on('close', () => {
    if (failed) return;
    try {
      parser.finish();
    } catch (error: unknown) {
      fail(error);
    }
  });
}

if (require.main === module) {
  run();
}
