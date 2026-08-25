use std::io::{self, BufRead, Write};

use filler::{choose_move, format_move, symbols_for_player, terminal, ProtocolParser};

fn run<R: BufRead, W: Write>(mut input: R, mut output: W) -> Result<(), String> {
    let mut parser = ProtocolParser::new();
    let mut line = String::new();
    let mut turn_number = 0;

    loop {
        line.clear();
        let bytes_read = input
            .read_line(&mut line)
            .map_err(|error| format!("Не удалось прочитать stdin: {error}"))?;
        if bytes_read == 0 {
            break;
        }
        if let Some(turn) = parser.push(&line)? {
            let player = parser
                .player()
                .ok_or_else(|| "Номер игрока не получен".to_string())?;
            let symbols = symbols_for_player(player)?;
            turn_number += 1;
            terminal::visualize(&turn.board, symbols, turn_number);
            output
                .write_all(format_move(choose_move(&turn, symbols)).as_bytes())
                .and_then(|_| output.flush())
                .map_err(|error| format!("Не удалось записать ход: {error}"))?;
        }
    }
    parser.finish()
}

fn main() {
    if let Err(error) = run(io::stdin().lock(), io::stdout().lock()) {
        eprintln!("Ошибка протокола: {error}");
        std::process::exit(1);
    }
}
