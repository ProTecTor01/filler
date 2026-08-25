use std::io::{self, Write};

#[cfg(unix)]
use std::fs::OpenOptions;

use crate::{Board, PlayerSymbols};

const RESET: &str = "\x1b[0m";
const DIM: &str = "\x1b[2m";
const OWN: &str = "\x1b[96m";
const OPPONENT: &str = "\x1b[91m";

pub fn render_board(board: &Board, symbols: PlayerSymbols) -> String {
    let mut result = String::new();
    for (row_index, row) in board.cells.iter().enumerate() {
        for cell in row {
            if symbols.is_own(*cell) {
                result.push_str(OWN);
                result.push('█');
            } else if symbols.is_opponent(*cell) {
                result.push_str(OPPONENT);
                result.push('█');
            } else {
                result.push_str(DIM);
                result.push('·');
            }
            result.push_str(RESET);
        }
        if row_index + 1 < board.height {
            result.push('\n');
        }
    }
    result
}

pub fn visualize(board: &Board, symbols: PlayerSymbols, turn_number: usize) {
    if std::env::var("FILLER_VISUALIZE").as_deref() != Ok("1") {
        return;
    }
    let output = format!("\nХод {turn_number}\n{}\n", render_board(board, symbols));
    write_visualization(output.as_bytes());
}

fn write_visualization(output: &[u8]) {
    #[cfg(unix)]
    if let Ok(mut terminal) = OpenOptions::new().write(true).open("/dev/tty") {
        let _ = terminal.write_all(output);
        return;
    }
    let _ = io::stderr().write_all(output);
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::symbols_for_player;

    #[test]
    fn renders_both_players_and_empty_cells() {
        let rendered = render_board(&Board::from_rows(&["@.$"]), symbols_for_player(1).unwrap());
        assert!(rendered.contains(OWN));
        assert!(rendered.contains(OPPONENT));
        assert!(rendered.contains(DIM));
    }
}
