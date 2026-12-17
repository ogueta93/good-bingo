use thiserror::Error;

use crate::number_set::NumberSet;
use crate::values::{BallNumber, SeriesId};

pub const ROWS: usize = 3;
pub const COLUMNS: usize = 9;
const NUMBERS_PER_ROW: usize = 5;

pub type CardLayout = [[Option<u8>; COLUMNS]; ROWS];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Error)]
pub enum CardError {
    #[error("number {number} is outside 1-90")]
    InvalidNumber { number: u8 },
    #[error("number {number} does not belong to column {column}")]
    ColumnRange { number: u8, column: usize },
    #[error("row {row} has {count} numbers instead of 5")]
    InvalidRow { row: usize, count: usize },
    #[error("column {column} is empty")]
    EmptyColumn { column: usize },
    #[error("column {column} is not in ascending order")]
    UnsortedColumn { column: usize },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum CardOrigin {
    Pool { series: SeriesId },
    Physical,
}

impl CardOrigin {
    pub fn is_physical(self) -> bool {
        matches!(self, CardOrigin::Physical)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Card {
    grid: [[Option<BallNumber>; COLUMNS]; ROWS],
    rows: [NumberSet; ROWS],
    numbers: NumberSet,
}

impl Card {
    pub fn new(layout: CardLayout) -> Result<Self, CardError> {
        let grid = Self::parse_grid(layout)?;
        Self::validate_rows(&grid)?;
        Self::validate_columns(&grid)?;

        let rows = grid.map(|row| row.iter().flatten().copied().collect::<NumberSet>());
        let numbers = rows
            .iter()
            .fold(NumberSet::EMPTY, |all, row| all.union(*row));
        Ok(Self {
            grid,
            rows,
            numbers,
        })
    }

    pub fn cell(&self, row: usize, column: usize) -> Option<BallNumber> {
        self.grid[row][column]
    }

    pub fn layout(&self) -> CardLayout {
        self.grid
            .map(|row| row.map(|cell| cell.map(BallNumber::value)))
    }

    pub fn numbers(&self) -> NumberSet {
        self.numbers
    }

    pub fn rows(&self) -> [NumberSet; ROWS] {
        self.rows
    }

    pub fn contains(&self, number: BallNumber) -> bool {
        self.numbers.contains(number)
    }

    fn parse_grid(layout: CardLayout) -> Result<[[Option<BallNumber>; COLUMNS]; ROWS], CardError> {
        let mut grid = [[None; COLUMNS]; ROWS];
        for (row, cells) in layout.iter().enumerate() {
            for (column, cell) in cells.iter().enumerate() {
                if let Some(value) = *cell {
                    let number = BallNumber::new(value)
                        .map_err(|_| CardError::InvalidNumber { number: value })?;
                    if number.column() != column {
                        return Err(CardError::ColumnRange {
                            number: value,
                            column: column + 1,
                        });
                    }
                    grid[row][column] = Some(number);
                }
            }
        }
        Ok(grid)
    }

    fn validate_rows(grid: &[[Option<BallNumber>; COLUMNS]; ROWS]) -> Result<(), CardError> {
        for (row, cells) in grid.iter().enumerate() {
            let count = cells.iter().flatten().count();
            if count != NUMBERS_PER_ROW {
                return Err(CardError::InvalidRow {
                    row: row + 1,
                    count,
                });
            }
        }
        Ok(())
    }

    fn validate_columns(grid: &[[Option<BallNumber>; COLUMNS]; ROWS]) -> Result<(), CardError> {
        for column in 0..COLUMNS {
            let numbers: Vec<BallNumber> = grid.iter().filter_map(|row| row[column]).collect();
            if numbers.is_empty() {
                return Err(CardError::EmptyColumn { column: column + 1 });
            }
            if numbers.windows(2).any(|pair| pair[0] >= pair[1]) {
                return Err(CardError::UnsortedColumn { column: column + 1 });
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests;
