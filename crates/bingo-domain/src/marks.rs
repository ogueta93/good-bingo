use std::collections::HashMap;

use crate::card::Card;
use crate::errors::SessionError;
use crate::number_set::NumberSet;
use crate::values::{BallNumber, CardId};

#[derive(Debug, Clone, Default)]
pub(crate) struct Marks {
    by_card: HashMap<CardId, NumberSet>,
}

impl Marks {
    pub fn mark(
        &mut self,
        id: CardId,
        card: &Card,
        number: BallNumber,
        drawn: NumberSet,
    ) -> Result<(), SessionError> {
        if !card.contains(number) {
            return Err(SessionError::NumberNotOnCard);
        }
        if !drawn.contains(number) {
            return Err(SessionError::NumberNotDrawn);
        }
        self.by_card.entry(id).or_default().insert(number);
        Ok(())
    }

    pub fn unmark(&mut self, id: CardId, number: BallNumber) {
        if let Some(marked) = self.by_card.get_mut(&id) {
            marked.remove(number);
        }
    }

    pub fn of(&self, id: CardId) -> NumberSet {
        self.by_card.get(&id).copied().unwrap_or_default()
    }
}
