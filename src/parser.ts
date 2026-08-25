import { Board, Piece, PlayerSymbols, Turn } from './types';

const PLAYER_PATTERN = /^\$\$\$\s+exec\s+p([12])\s*:/i;
const BOARD_PATTERN = /^(?:Anfield|Plateau)\s+(\d+)\s+(\d+)\s*:/i;
const PIECE_PATTERN = /^Piece\s+(\d+)\s+(\d+)\s*:/i;
const BOARD_ROW_PATTERN = /^\s*\d+\s+([^\s]+)\s*$/;

export function symbolsForPlayer(player: 1 | 2): PlayerSymbols {
  return player === 1
    ? { own: new Set(['@', 'a']), opponent: new Set(['$', 's']) }
    : { own: new Set(['$', 's']), opponent: new Set(['@', 'a']) };
}

export function parsePlayer(line: string): 1 | 2 {
  const match = PLAYER_PATTERN.exec(line.trim());
  if (match === null) {
    throw new Error(`Некорректная строка игрока: ${line}`);
  }
  return match[1] === '1' ? 1 : 2;
}

function createPiece(width: number, height: number, cells: readonly string[]): Piece {
  if (cells.length !== height || cells.some((row) => row.length !== width)) {
    throw new Error('Размеры фигуры не совпадают с заголовком');
  }

  const occupied: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < cells.length; y += 1) {
    const row = cells[y]!;
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== '.') {
        occupied.push({ x, y });
      }
    }
  }

  if (occupied.length === 0) {
    throw new Error('Фигура не содержит занятых клеток');
  }
  return { width, height, cells: [...cells], occupied };
}

export class ProtocolParser {
  private state: 'header' | 'board' | 'piece' = 'header';
  private boardWidth = 0;
  private boardHeight = 0;
  private boardRows: string[] = [];
  private pieceWidth = 0;
  private pieceHeight = 0;
  private pieceRows: string[] = [];
  private playerNumber?: 1 | 2;
  private completedTurns = 0;

  public get player(): 1 | 2 | undefined {
    return this.playerNumber;
  }

  public push(lineWithEnding: string): Turn | undefined {
    const line = lineWithEnding.replace(/\r$/, '');

    if (PLAYER_PATTERN.test(line.trim())) {
      this.playerNumber = parsePlayer(line);
      return undefined;
    }

    const boardHeader = BOARD_PATTERN.exec(line.trim());
    if (boardHeader !== null) {
      this.boardWidth = Number(boardHeader[1]);
      this.boardHeight = Number(boardHeader[2]);
      this.boardRows = [];
      this.state = 'board';
      return undefined;
    }

    const pieceHeader = PIECE_PATTERN.exec(line.trim());
    if (pieceHeader !== null) {
      if (this.boardRows.length !== this.boardHeight) {
        throw new Error('Получено неверное количество строк поля');
      }
      this.pieceWidth = Number(pieceHeader[1]);
      this.pieceHeight = Number(pieceHeader[2]);
      this.pieceRows = [];
      this.state = 'piece';
      return undefined;
    }

    if (this.state === 'board') {
      const rowMatch = BOARD_ROW_PATTERN.exec(line);
      if (rowMatch !== null && rowMatch[1]!.length === this.boardWidth) {
        this.boardRows.push(rowMatch[1]!);
      }
      return undefined;
    }

    if (this.state === 'piece') {
      const row = line.trim();
      if (row.length !== this.pieceWidth) {
        throw new Error('Ширина строки фигуры не совпадает с заголовком');
      }
      this.pieceRows.push(row);
      if (this.pieceRows.length === this.pieceHeight) {
        const board: Board = {
          width: this.boardWidth,
          height: this.boardHeight,
          cells: [...this.boardRows]
        };
        const piece = createPiece(this.pieceWidth, this.pieceHeight, this.pieceRows);
        this.state = 'header';
        this.completedTurns += 1;
        return { board, piece };
      }
    }

    return undefined;
  }

  public finish(): void {
    if (this.playerNumber === undefined) {
      throw new Error('Номер игрока не получен');
    }
    if (this.state === 'board') {
      throw new Error('Ввод завершён до получения фигуры');
    }
    if (this.state === 'piece') {
      throw new Error('Ввод завершён до получения всех строк фигуры');
    }
    if (this.completedTurns === 0) {
      throw new Error('Не получено ни одного полного хода');
    }
  }
}

export function parseTurn(input: string): { player: 1 | 2; turn: Turn } {
  const parser = new ProtocolParser();
  let turn: Turn | undefined;
  for (const line of input.split(/\n/)) {
    turn = parser.push(line) ?? turn;
  }
  parser.finish();
  if (parser.player === undefined || turn === undefined) {
    throw new Error('Во входе отсутствуют игрок, поле или фигура');
  }
  return { player: parser.player, turn };
}
