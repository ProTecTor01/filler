use std::collections::HashSet;

use crate::model::{Board, Move, Piece, Placement, PlayerSymbols, Point};

pub fn validate_placement(
    board: &Board,
    piece: &Piece,
    position: Move,
    symbols: PlayerSymbols,
) -> Option<Placement> {
    let mut own_overlaps = 0;
    let mut cells = Vec::with_capacity(piece.occupied.len());

    for offset in &piece.occupied {
        let point = Point {
            x: position.x + offset.x,
            y: position.y + offset.y,
        };
        let board_cell = board.cell(point)?;
        if symbols.is_opponent(board_cell) {
            return None;
        }
        if symbols.is_own(board_cell) {
            own_overlaps += 1;
            if own_overlaps > 1 {
                return None;
            }
        }
        cells.push(point);
    }

    (own_overlaps == 1).then_some(Placement { position, cells })
}

pub fn board_points(board: &Board, symbols: [u8; 2]) -> Vec<Point> {
    let mut points = Vec::new();
    for (y, row) in board.cells.iter().enumerate() {
        for (x, cell) in row.iter().enumerate() {
            if symbols.contains(cell) {
                points.push(Point {
                    x: x as i32,
                    y: y as i32,
                });
            }
        }
    }
    points
}

pub fn find_valid_placements(
    board: &Board,
    piece: &Piece,
    symbols: PlayerSymbols,
) -> Vec<Placement> {
    let own_cells = board_points(board, symbols.own);
    let mut seen = HashSet::new();
    let mut placements = Vec::new();

    for own in own_cells {
        for offset in &piece.occupied {
            let position = Move {
                x: own.x - offset.x,
                y: own.y - offset.y,
            };
            if !seen.insert(position) {
                continue;
            }
            if let Some(placement) = validate_placement(board, piece, position, symbols) {
                placements.push(placement);
            }
        }
    }
    placements
}

pub fn format_move(position: Option<Move>) -> String {
    position.map_or_else(
        || "0 0\n".to_string(),
        |position| format!("{} {}\n", position.x, position.y),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{symbols_for_player, Piece};

    fn board() -> Board {
        Board::from_rows(&[".....", ".@@..", "...$.", "....."])
    }

    fn piece() -> Piece {
        Piece::from_rows(&["##", ".#"]).unwrap()
    }

    #[test]
    fn accepts_exactly_one_own_overlap() {
        assert!(validate_placement(
            &board(),
            &piece(),
            Move { x: 0, y: 0 },
            symbols_for_player(1).unwrap()
        )
        .is_some());
    }

    #[test]
    fn rejects_zero_or_two_own_overlaps() {
        let symbols = symbols_for_player(1).unwrap();
        assert!(validate_placement(&board(), &piece(), Move { x: 3, y: 0 }, symbols).is_none());
        assert!(validate_placement(&board(), &piece(), Move { x: 1, y: 1 }, symbols).is_none());
    }

    #[test]
    fn rejects_opponent_overlap() {
        assert!(validate_placement(
            &board(),
            &piece(),
            Move { x: 2, y: 1 },
            symbols_for_player(1).unwrap()
        )
        .is_none());
    }

    #[test]
    fn rejects_all_out_of_bounds_directions() {
        let symbols = symbols_for_player(1).unwrap();
        for position in [
            Move { x: -1, y: 0 },
            Move { x: 0, y: -1 },
            Move { x: 4, y: 0 },
            Move { x: 0, y: 3 },
        ] {
            assert!(validate_placement(&board(), &piece(), position, symbols).is_none());
        }
    }

    #[test]
    fn recognizes_lowercase_recent_cells() {
        let board = Board::from_rows(&["....", ".a..", "..s."]);
        let piece = Piece::from_rows(&["#"]).unwrap();
        assert!(validate_placement(
            &board,
            &piece,
            Move { x: 1, y: 1 },
            symbols_for_player(1).unwrap()
        )
        .is_some());
        assert!(validate_placement(
            &board,
            &piece,
            Move { x: 2, y: 2 },
            symbols_for_player(2).unwrap()
        )
        .is_some());
    }

    #[test]
    fn finds_only_unique_valid_positions() {
        let board = board();
        let piece = piece();
        let symbols = symbols_for_player(1).unwrap();
        let placements = find_valid_placements(&board, &piece, symbols);
        assert!(!placements.is_empty());
        let unique: HashSet<_> = placements.iter().map(|value| value.position).collect();
        assert_eq!(unique.len(), placements.len());
        assert!(placements.iter().all(|value| {
            validate_placement(&board, &piece, value.position, symbols).is_some()
        }));
    }

    #[test]
    fn formats_coordinates_exactly() {
        assert_eq!(format_move(Some(Move { x: 7, y: 2 })), "7 2\n");
        assert_eq!(format_move(None), "0 0\n");
    }
}
