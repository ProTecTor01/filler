import * as readline from 'node:readline';
import { ProtocolParser, symbolsForPlayer } from './parser';
import { formatMove } from './placement';
import { chooseMove } from './strategy';
import { visualize } from './visualizer';

export function run(): void {
  const parser = new ProtocolParser();
  let turnNumber = 0;
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  lines.on('line', (line: string) => {
    try {
      const turn = parser.push(line);
      if (turn === undefined) return;
      if (parser.player === undefined) throw new Error('Номер игрока не получен');
      const symbols = symbolsForPlayer(parser.player);
      turnNumber += 1;
      visualize(turn.board, symbols, turnNumber);
      process.stdout.write(formatMove(chooseMove(turn, symbols)));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`Ошибка протокола: ${message}\n`);
      process.stdout.write('0 0\n');
    }
  });
}

if (require.main === module) {
  run();
}
