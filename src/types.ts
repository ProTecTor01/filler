export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Board {
  readonly width: number;
  readonly height: number;
  readonly cells: readonly string[];
}

export interface Piece {
  readonly width: number;
  readonly height: number;
  readonly cells: readonly string[];
  readonly occupied: readonly Point[];
}

export interface Turn {
  readonly board: Board;
  readonly piece: Piece;
}

export interface PlayerSymbols {
  readonly own: ReadonlySet<string>;
  readonly opponent: ReadonlySet<string>;
}

export interface Move {
  readonly x: number;
  readonly y: number;
}

export interface Placement extends Move {
  readonly cells: readonly Point[];
}
