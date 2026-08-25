use crate::model::{occupied_cells, Board, Piece, PlayerSymbols, Turn};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
enum State {
    Header,
    Board,
    Piece,
}

pub struct ProtocolParser {
    state: State,
    board_width: usize,
    board_height: usize,
    board_rows: Vec<Vec<u8>>,
    piece_width: usize,
    piece_height: usize,
    piece_rows: Vec<Vec<u8>>,
    player: Option<u8>,
    completed_turns: usize,
}

impl Default for ProtocolParser {
    fn default() -> Self {
        Self {
            state: State::Header,
            board_width: 0,
            board_height: 0,
            board_rows: Vec::new(),
            piece_width: 0,
            piece_height: 0,
            piece_rows: Vec::new(),
            player: None,
            completed_turns: 0,
        }
    }
}

impl ProtocolParser {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn player(&self) -> Option<u8> {
        self.player
    }

    pub fn push(&mut self, input: &str) -> Result<Option<Turn>, String> {
        let line = input.trim_end_matches(['\r', '\n']);
        let trimmed = line.trim();

        if trimmed.to_ascii_lowercase().starts_with("$$$ exec p") {
            self.player = Some(parse_player(trimmed)?);
            return Ok(None);
        }

        if let Some((width, height)) = parse_dimensions(trimmed, &["Anfield", "Plateau"]) {
            if width == 0 || height == 0 {
                return Err("Размеры поля должны быть положительными".into());
            }
            self.board_width = width;
            self.board_height = height;
            self.board_rows.clear();
            self.state = State::Board;
            return Ok(None);
        }

        if let Some((width, height)) = parse_dimensions(trimmed, &["Piece"]) {
            if self.state != State::Board || self.board_rows.len() != self.board_height {
                return Err("Получено неверное количество строк поля".into());
            }
            if width == 0 || height == 0 {
                return Err("Размеры фигуры должны быть положительными".into());
            }
            self.piece_width = width;
            self.piece_height = height;
            self.piece_rows.clear();
            self.state = State::Piece;
            return Ok(None);
        }

        match self.state {
            State::Board => {
                if let Some(row) = parse_board_row(line, self.board_width) {
                    if self.board_rows.len() >= self.board_height {
                        return Err("Получено слишком много строк поля".into());
                    }
                    self.board_rows.push(row);
                }
                Ok(None)
            }
            State::Piece => {
                let row = trimmed.as_bytes().to_vec();
                if row.len() != self.piece_width {
                    return Err("Ширина строки фигуры не совпадает с заголовком".into());
                }
                self.piece_rows.push(row);
                if self.piece_rows.len() > self.piece_height {
                    return Err("Получено слишком много строк фигуры".into());
                }
                if self.piece_rows.len() != self.piece_height {
                    return Ok(None);
                }

                let occupied = occupied_cells(&self.piece_rows);
                if occupied.is_empty() {
                    return Err("Фигура не содержит занятых клеток".into());
                }
                let turn = Turn {
                    board: Board {
                        width: self.board_width,
                        height: self.board_height,
                        cells: self.board_rows.clone(),
                    },
                    piece: Piece {
                        width: self.piece_width,
                        height: self.piece_height,
                        cells: self.piece_rows.clone(),
                        occupied,
                    },
                };
                self.state = State::Header;
                self.completed_turns += 1;
                Ok(Some(turn))
            }
            State::Header => Ok(None),
        }
    }

    pub fn finish(&self) -> Result<(), String> {
        if self.player.is_none() {
            return Err("Номер игрока не получен".into());
        }
        match self.state {
            State::Board => return Err("Ввод завершён до получения фигуры".into()),
            State::Piece => return Err("Ввод завершён до получения всех строк фигуры".into()),
            State::Header => {}
        }
        if self.completed_turns == 0 {
            return Err("Не получено ни одного полного хода".into());
        }
        Ok(())
    }
}

fn parse_dimensions(line: &str, allowed_names: &[&str]) -> Option<(usize, usize)> {
    let line = line.strip_suffix(':')?;
    let mut parts = line.split_whitespace();
    let name = parts.next()?;
    if !allowed_names
        .iter()
        .any(|allowed| name.eq_ignore_ascii_case(allowed))
    {
        return None;
    }
    let width = parts.next()?.parse().ok()?;
    let height = parts.next()?.parse().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some((width, height))
}

fn parse_board_row(line: &str, width: usize) -> Option<Vec<u8>> {
    let mut parts = line.split_whitespace();
    let index = parts.next()?;
    let row = parts.next()?;
    if parts.next().is_some()
        || !index.bytes().all(|byte| byte.is_ascii_digit())
        || row.len() != width
    {
        return None;
    }
    Some(row.as_bytes().to_vec())
}

pub fn parse_player(line: &str) -> Result<u8, String> {
    let lower = line.trim().to_ascii_lowercase();
    let rest = lower
        .strip_prefix("$$$ exec p")
        .ok_or_else(|| format!("Некорректная строка игрока: {line}"))?;
    let player = rest
        .chars()
        .next()
        .and_then(|value| value.to_digit(10))
        .map(|value| value as u8)
        .filter(|value| matches!(value, 1 | 2))
        .ok_or_else(|| format!("Некорректная строка игрока: {line}"))?;
    if !rest[1..].trim_start().starts_with(':') {
        return Err(format!("Некорректная строка игрока: {line}"));
    }
    Ok(player)
}

pub fn symbols_for_player(player: u8) -> Result<PlayerSymbols, String> {
    match player {
        1 => Ok(PlayerSymbols {
            own: *b"@a",
            opponent: *b"$s",
        }),
        2 => Ok(PlayerSymbols {
            own: *b"$s",
            opponent: *b"@a",
        }),
        _ => Err(format!("Некорректный номер игрока: {player}")),
    }
}

pub fn parse_turn(input: &str) -> Result<(u8, Turn), String> {
    let mut parser = ProtocolParser::new();
    let mut last_turn = None;
    for line in input.lines() {
        if let Some(turn) = parser.push(line)? {
            last_turn = Some(turn);
        }
    }
    parser.finish()?;
    let player = parser
        .player()
        .ok_or_else(|| "Во входе отсутствует игрок".to_string())?;
    let turn = last_turn.ok_or_else(|| "Во входе отсутствуют поле или фигура".to_string())?;
    Ok((player, turn))
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = "$$$ exec p1 : [robots/bender]\n\
Anfield 5 4:\n\
    01234\n\
000 .....\n\
001 ..@..\n\
002 .....\n\
003 ...$.\n\
Piece 4 2:\n\
.OO.\n\
..O.\n";

    #[test]
    fn parses_player_number() {
        assert_eq!(parse_player("$$$ exec p2 : [./filler]").unwrap(), 2);
        assert!(parse_player("player 2").is_err());
    }

    #[test]
    fn parses_board_and_piece() {
        let (player, turn) = parse_turn(SAMPLE).unwrap();
        assert_eq!(player, 1);
        assert_eq!(
            turn.board,
            Board::from_rows(&[".....", "..@..", ".....", "...$."])
        );
        assert_eq!(turn.piece.width, 4);
        assert_eq!(turn.piece.height, 2);
        assert_eq!(
            turn.piece.occupied,
            vec![
                crate::Point { x: 1, y: 0 },
                crate::Point { x: 2, y: 0 },
                crate::Point { x: 2, y: 1 }
            ]
        );
    }

    #[test]
    fn streaming_parser_returns_only_complete_turn() {
        let mut parser = ProtocolParser::new();
        let lines: Vec<_> = SAMPLE.lines().collect();
        for line in &lines[..lines.len() - 1] {
            assert!(parser.push(line).unwrap().is_none());
        }
        assert!(parser.push(lines[lines.len() - 1]).unwrap().is_some());
        assert!(parser.finish().is_ok());
    }

    #[test]
    fn rejects_incomplete_input() {
        let mut parser = ProtocolParser::new();
        parser.push("$$$ exec p1 : [./filler]").unwrap();
        parser.push("Anfield 3 2:").unwrap();
        parser.push("000 .@.").unwrap();
        assert!(parser.finish().unwrap_err().contains("фигуры"));
    }

    #[test]
    fn supports_plateau_header() {
        let input = SAMPLE.replace("Anfield", "Plateau");
        assert_eq!(parse_turn(&input).unwrap().1.board.width, 5);
    }
}
