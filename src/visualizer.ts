import { Board, PlayerSymbols } from './types';

const RESET = '\u001b[0m';
const DIM = '\u001b[2m';
const OWN = '\u001b[96m';
const OPPONENT = '\u001b[91m';

export function renderBoard(board: Board, symbols: PlayerSymbols): string {
  return board.cells.map((row) => [...row].map((cell) => {
    if (symbols.own.has(cell)) return `${OWN}█${RESET}`;
    if (symbols.opponent.has(cell)) return `${OPPONENT}█${RESET}`;
    return `${DIM}·${RESET}`;
  }).join('')).join('\n');
}

export function visualize(board: Board, symbols: PlayerSymbols, turnNumber: number): void {
  if (process.env.FILLER_VISUALIZE !== '1') return;
  process.stderr.write(`\nХод ${turnNumber}\n${renderBoard(board, symbols)}\n`);
}
