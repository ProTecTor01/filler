#[derive(Clone, Copy, Debug, Eq, Hash, PartialEq)]
pub struct Point {
    pub x: i32,
    pub y: i32,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Board {
    pub width: usize,
    pub height: usize,
    pub cells: Vec<Vec<u8>>,
}

impl Board {
    pub fn from_rows(rows: &[&str]) -> Self {
        let height = rows.len();
        let width = rows.first().map_or(0, |row| row.len());
        Self {
            width,
            height,
            cells: rows.iter().map(|row| row.as_bytes().to_vec()).collect(),
        }
    }

    pub fn cell(&self, point: Point) -> Option<u8> {
        if point.x < 0 || point.y < 0 {
            return None;
        }
        self.cells
            .get(point.y as usize)
            .and_then(|row| row.get(point.x as usize))
            .copied()
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Piece {
    pub width: usize,
    pub height: usize,
    pub cells: Vec<Vec<u8>>,
    pub occupied: Vec<Point>,
}

impl Piece {
    pub fn from_rows(rows: &[&str]) -> Result<Self, String> {
        let height = rows.len();
        let width = rows.first().map_or(0, |row| row.len());
        if height == 0 || width == 0 || rows.iter().any(|row| row.len() != width) {
            return Err("Некорректные размеры фигуры".into());
        }
        let cells: Vec<Vec<u8>> = rows.iter().map(|row| row.as_bytes().to_vec()).collect();
        let occupied = occupied_cells(&cells);
        if occupied.is_empty() {
            return Err("Фигура не содержит занятых клеток".into());
        }
        Ok(Self {
            width,
            height,
            cells,
            occupied,
        })
    }
}

pub(crate) fn occupied_cells(cells: &[Vec<u8>]) -> Vec<Point> {
    let mut occupied = Vec::new();
    for (y, row) in cells.iter().enumerate() {
        for (x, cell) in row.iter().enumerate() {
            if *cell != b'.' {
                occupied.push(Point {
                    x: x as i32,
                    y: y as i32,
                });
            }
        }
    }
    occupied
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Turn {
    pub board: Board,
    pub piece: Piece,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct PlayerSymbols {
    pub own: [u8; 2],
    pub opponent: [u8; 2],
}

impl PlayerSymbols {
    pub fn is_own(self, cell: u8) -> bool {
        self.own.contains(&cell)
    }

    pub fn is_opponent(self, cell: u8) -> bool {
        self.opponent.contains(&cell)
    }
}

#[derive(Clone, Copy, Debug, Eq, Hash, PartialEq)]
pub struct Move {
    pub x: i32,
    pub y: i32,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Placement {
    pub position: Move,
    pub cells: Vec<Point>,
}
