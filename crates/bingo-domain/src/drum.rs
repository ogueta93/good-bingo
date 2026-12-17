use crate::errors::SessionError;
use crate::number_set::NumberSet;
use crate::random::RandomSource;
use crate::values::{BallNumber, DrawPosition};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DrawnBall {
    pub number: BallNumber,
    pub position: DrawPosition,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Drum {
    remaining: Vec<BallNumber>,
    history: Vec<BallNumber>,
    drawn: NumberSet,
}

impl Default for Drum {
    fn default() -> Self {
        Self {
            remaining: BallNumber::all().collect(),
            history: Vec::new(),
            drawn: NumberSet::EMPTY,
        }
    }
}

impl Drum {
    pub(crate) fn draw<R: RandomSource + ?Sized>(
        &mut self,
        random: &mut R,
    ) -> Result<DrawnBall, SessionError> {
        if self.remaining.is_empty() {
            return Err(SessionError::DrumEmpty);
        }
        let number = self
            .remaining
            .swap_remove(random.next_below(self.remaining.len()));
        self.history.push(number);
        self.drawn.insert(number);
        Ok(DrawnBall {
            number,
            position: self.position(),
        })
    }

    pub fn history(&self) -> &[BallNumber] {
        &self.history
    }

    pub fn remaining(&self) -> &[BallNumber] {
        &self.remaining
    }

    pub fn drawn(&self) -> NumberSet {
        self.drawn
    }

    pub fn is_drawn(&self, number: BallNumber) -> bool {
        self.drawn.contains(number)
    }

    pub fn is_empty(&self) -> bool {
        self.remaining.is_empty()
    }

    pub fn position(&self) -> DrawPosition {
        DrawPosition::new(self.history.len() as u8).unwrap_or_default()
    }
}

#[cfg(test)]
mod tests;
