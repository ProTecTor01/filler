use std::io::Write;
use std::process::{Command, Output, Stdio};

use filler::{parse_turn, symbols_for_player, validate_placement, Move};

const TURN: &str = "$$$ exec p1 : [./filler]\n\
Anfield 5 4:\n\
    01234\n\
000 .....\n\
001 ..@..\n\
002 .....\n\
003 ...$.\n\
Piece 2 2:\n\
OO\n\
O.\n";

fn run_cli(input: &str) -> Output {
    let mut child = Command::new(env!("CARGO_BIN_EXE_filler"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child
        .stdin
        .take()
        .unwrap()
        .write_all(input.as_bytes())
        .unwrap();
    child.wait_with_output().unwrap()
}

fn parse_move(line: &str) -> Move {
    let mut values = line.split_whitespace();
    let position = Move {
        x: values.next().unwrap().parse().unwrap(),
        y: values.next().unwrap().parse().unwrap(),
    };
    assert!(values.next().is_none());
    position
}

#[test]
fn cli_reads_stdin_and_prints_one_valid_move() {
    let result = run_cli(TURN);
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let output = String::from_utf8(result.stdout).unwrap();
    assert_eq!(output.lines().count(), 1);
    let position = parse_move(output.trim());
    let (player, turn) = parse_turn(TURN).unwrap();
    assert!(validate_placement(
        &turn.board,
        &turn.piece,
        position,
        symbols_for_player(player).unwrap()
    )
    .is_some());
}

#[test]
fn cli_handles_multiple_turns_in_one_process() {
    let second = "Anfield 5 4:\n\
    01234\n\
000 .....\n\
001 ..@@.\n\
002 .....\n\
003 ...$.\n\
Piece 1 1:\n\
O\n";
    let result = run_cli(&format!("{TURN}{second}"));
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let output = String::from_utf8(result.stdout).unwrap();
    assert_eq!(output.lines().count(), 2);
    assert!(output
        .lines()
        .all(|line| line.split_whitespace().count() == 2));
}

#[test]
fn cli_returns_zero_zero_when_no_move_exists() {
    let input = "$$$ exec p1 : [./filler]\n\
Anfield 2 2:\n\
  01\n\
0 @$\n\
1 $$\n\
Piece 2 1:\n\
OO\n";
    let result = run_cli(input);
    assert!(result.status.success());
    assert_eq!(result.stdout, b"0 0\n");
}

#[test]
fn cli_rejects_corrupted_or_incomplete_input() {
    let input = "$$$ exec p1 : [./filler]\nAnfield 3 2:\n000 .@.\n";
    let result = run_cli(input);
    assert!(!result.status.success());
    assert!(result.stdout.is_empty());
    assert!(String::from_utf8_lossy(&result.stderr).contains("Ошибка протокола"));
}
