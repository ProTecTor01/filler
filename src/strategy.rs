use std::cmp::Ordering;
use std::collections::{HashSet, VecDeque};

use crate::model::{Board, Move, Placement, PlayerSymbols, Point, Turn};
use crate::placement::{board_points, find_valid_placements};

const DIRECTIONS: [Point; 4] = [
    Point { x: 1, y: 0 },
    Point { x: -1, y: 0 },
    Point { x: 0, y: 1 },
    Point { x: 0, y: -1 },
];

fn index_of(board: &Board, point: Point) -> usize {
    point.y as usize * board.width + point.x as usize
}

fn distance_map(board: &Board, sources: &[Point]) -> Vec<i32> {
    let unreachable = (board.width + board.height + 1) as i32;
    let mut distances = vec![unreachable; board.width * board.height];
    let mut queue = VecDeque::with_capacity(board.width * board.height);
    for source in sources {
        let index = index_of(board, *source);
        if distances[index] == 0 {
            continue;
        }
        distances[index] = 0;
        queue.push_back(*source);
    }
    while let Some(point) = queue.pop_front() {
        let next_distance = distances[index_of(board, point)] + 1;
        for direction in DIRECTIONS {
            let next = Point {
                x: point.x + direction.x,
                y: point.y + direction.y,
            };
            if next.x < 0
                || next.y < 0
                || next.x >= board.width as i32
                || next.y >= board.height as i32
            {
                continue;
            }
            let index = index_of(board, next);
            if distances[index] <= next_distance {
                continue;
            }
            distances[index] = next_distance;
            queue.push_back(next);
        }
    }
    distances
}

fn count_open_edges(board: &Board, placement: &Placement) -> usize {
    let mut unique = HashSet::new();
    for point in &placement.cells {
        for direction in DIRECTIONS {
            let next = Point {
                x: point.x + direction.x,
                y: point.y + direction.y,
            };
            if board.cell(next) == Some(b'.') {
                unique.insert(next);
            }
        }
    }
    unique.len()
}

fn base_score(
    board: &Board,
    placement: &Placement,
    opponent_distances: &[i32],
    own_distances: &[i32],
) -> f64 {
    let mut nearest_opponent = i32::MAX;
    let mut total_opponent_distance = 0;
    let mut expansion = 0;
    for point in &placement.cells {
        let index = index_of(board, *point);
        nearest_opponent = nearest_opponent.min(opponent_distances[index]);
        total_opponent_distance += opponent_distances[index];
        expansion += own_distances[index];
    }
    let average_opponent_distance = total_opponent_distance as f64 / placement.cells.len() as f64;
    -(nearest_opponent as f64) * 100.0 - average_opponent_distance * 3.0
        + expansion as f64 * 6.0
        + count_open_edges(board, placement) as f64 * 2.0
}

fn territory_gain(
    board: &Board,
    placement: &Placement,
    own_distances: &[i32],
    opponent_distances: &[i32],
) -> i32 {
    let mut gain = 0;
    for y in 0..board.height {
        for x in 0..board.width {
            if board.cells[y][x] != b'.' {
                continue;
            }
            let index = y * board.width + x;
            let old_distance = own_distances[index];
            let mut new_distance = old_distance;
            for source in &placement.cells {
                let distance = (x as i32 - source.x).abs() + (y as i32 - source.y).abs();
                new_distance = new_distance.min(distance);
            }
            let opponent_distance = opponent_distances[index];
            if new_distance < old_distance {
                if new_distance < opponent_distance && old_distance >= opponent_distance {
                    gain += 4;
                } else if new_distance == opponent_distance && old_distance > opponent_distance {
                    gain += 2;
                } else if new_distance < opponent_distance {
                    gain += 1;
                }
            }
        }
    }
    gain
}

fn deterministic_tie_break(position: Move) -> f64 {
    let x = (position.x + 101).wrapping_mul(73_856_093);
    let y = (position.y + 211).wrapping_mul(19_349_663);
    ((x ^ y) as u32) as f64 / u32::MAX as f64
}

pub fn choose_move(turn: &Turn, symbols: PlayerSymbols) -> Option<Move> {
    let placements = find_valid_placements(&turn.board, &turn.piece, symbols);
    if placements.is_empty() {
        return None;
    }

    let own_cells = board_points(&turn.board, symbols.own);
    let opponent_cells = board_points(&turn.board, symbols.opponent);
    let own_distances = distance_map(&turn.board, &own_cells);
    let opponent_distances = distance_map(&turn.board, &opponent_cells);
    let mut ranked: Vec<_> = placements
        .into_iter()
        .map(|placement| {
            let score = base_score(&turn.board, &placement, &opponent_distances, &own_distances);
            (placement, score)
        })
        .collect();
    ranked.sort_by(|left, right| right.1.partial_cmp(&left.1).unwrap_or(Ordering::Equal));

    ranked
        .into_iter()
        .take(32)
        .map(|(placement, base)| {
            let score = base
                + territory_gain(&turn.board, &placement, &own_distances, &opponent_distances)
                    as f64
                    * 8.0
                + deterministic_tie_break(placement.position) * 0.001;
            (placement.position, score)
        })
        .max_by(|left, right| left.1.partial_cmp(&right.1).unwrap_or(Ordering::Equal))
        .map(|value| value.0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{symbols_for_player, validate_placement, Piece};

    #[test]
    fn strategy_always_returns_valid_move() {
        let turn = Turn {
            board: Board::from_rows(&[".......", ".@.....", ".......", ".....$.", "......."]),
            piece: Piece::from_rows(&[".##", "##."]).unwrap(),
        };
        let symbols = symbols_for_player(1).unwrap();
        let position = choose_move(&turn, symbols).unwrap();
        assert!(validate_placement(&turn.board, &turn.piece, position, symbols).is_some());
    }

    #[test]
    fn returns_none_without_valid_move() {
        let turn = Turn {
            board: Board::from_rows(&["@$", "$$"]),
            piece: Piece::from_rows(&["##"]).unwrap(),
        };
        assert_eq!(choose_move(&turn, symbols_for_player(1).unwrap()), None);
    }

    #[test]
    fn works_for_second_player() {
        let turn = Turn {
            board: Board::from_rows(&["@...", "...$", "...."]),
            piece: Piece::from_rows(&["#", "#"]).unwrap(),
        };
        let symbols = symbols_for_player(2).unwrap();
        let position = choose_move(&turn, symbols).unwrap();
        assert!(validate_placement(&turn.board, &turn.piece, position, symbols).is_some());
    }
}
