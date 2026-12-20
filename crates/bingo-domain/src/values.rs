use std::fmt;
use std::iter::Sum;
use std::ops::{Add, AddAssign, Sub};

use thiserror::Error;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Error)]
pub enum ValueError {
    #[error("ball number {0} is outside 1-90")]
    BallNumberOutOfRange(u8),
    #[error("percentage {0} is above 100")]
    PercentageOutOfRange(u8),
    #[error("draw position {0} is above 90")]
    DrawPositionOutOfRange(u8),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct BallNumber(u8);

impl BallNumber {
    pub const MIN: u8 = 1;
    pub const MAX: u8 = 90;

    pub fn new(value: u8) -> Result<Self, ValueError> {
        if (Self::MIN..=Self::MAX).contains(&value) {
            Ok(Self(value))
        } else {
            Err(ValueError::BallNumberOutOfRange(value))
        }
    }

    pub fn value(self) -> u8 {
        self.0
    }

    pub fn column(self) -> usize {
        usize::from(self.0 / 10).min(8)
    }

    pub fn all() -> impl Iterator<Item = BallNumber> {
        (Self::MIN..=Self::MAX).map(BallNumber)
    }
}

impl fmt::Display for BallNumber {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.0)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub enum Currency {
    #[default]
    Euro,
    Dollar,
    Pound,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default)]
pub struct Money(u64);

impl Money {
    pub const ZERO: Money = Money(0);

    pub fn from_cents(cents: u64) -> Self {
        Self(cents)
    }

    pub fn cents(self) -> u64 {
        self.0
    }

    pub fn is_zero(self) -> bool {
        self.0 == 0
    }

    pub fn times(self, factor: u64) -> Money {
        Money(self.0 * factor)
    }

    pub fn percentage(self, percentage: Percentage) -> Money {
        Money(self.0 * u64::from(percentage.value()) / 100)
    }

    pub fn round_down_to(self, step: u64) -> Money {
        Money(self.0 - self.0 % step)
    }

    pub fn split(self, parts: u64) -> (Money, Money) {
        let share = self.0 / parts;
        (Money(share), Money(self.0 - share * parts))
    }
}

impl Add for Money {
    type Output = Money;

    fn add(self, other: Money) -> Money {
        Money(self.0 + other.0)
    }
}

impl AddAssign for Money {
    fn add_assign(&mut self, other: Money) {
        self.0 += other.0;
    }
}

impl Sub for Money {
    type Output = Money;

    fn sub(self, other: Money) -> Money {
        Money(self.0 - other.0)
    }
}

impl Sum for Money {
    fn sum<I: Iterator<Item = Money>>(iter: I) -> Money {
        iter.fold(Money::ZERO, Add::add)
    }
}

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}.{:02}", self.0 / 100, self.0 % 100)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default)]
pub struct Balance(i64);

impl Balance {
    pub fn between(won: Money, spent: Money) -> Self {
        Self(won.cents() as i64 - spent.cents() as i64)
    }

    pub fn cents(self) -> i64 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Percentage(u8);

impl Percentage {
    pub fn new(value: u8) -> Result<Self, ValueError> {
        if value <= 100 {
            Ok(Self(value))
        } else {
            Err(ValueError::PercentageOutOfRange(value))
        }
    }

    pub fn value(self) -> u8 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct CardId(u32);

impl CardId {
    pub fn new(value: u32) -> Self {
        Self(value)
    }

    pub fn value(self) -> u32 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct SeriesId(u32);

impl SeriesId {
    pub fn new(value: u32) -> Self {
        Self(value)
    }

    pub fn value(self) -> u32 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct PlayerId(u32);

impl PlayerId {
    pub fn new(value: u32) -> Self {
        Self(value)
    }

    pub fn value(self) -> u32 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct GameNumber(u32);

impl GameNumber {
    pub const FIRST: GameNumber = GameNumber(1);

    pub fn value(self) -> u32 {
        self.0
    }

    pub fn next(self) -> GameNumber {
        GameNumber(self.0 + 1)
    }
}

/// Position of a ball in the draw order; 0 means no ball has been drawn yet.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default)]
pub struct DrawPosition(u8);

impl DrawPosition {
    pub const NONE: DrawPosition = DrawPosition(0);

    pub fn new(value: u8) -> Result<Self, ValueError> {
        if value <= BallNumber::MAX {
            Ok(Self(value))
        } else {
            Err(ValueError::DrawPositionOutOfRange(value))
        }
    }

    pub fn value(self) -> u8 {
        self.0
    }
}

#[cfg(test)]
mod tests;
