use std::collections::BTreeMap;

use crate::card::Card;
use crate::claims::Figure;
use crate::game::figure_complete;
use crate::number_set::NumberSet;
use crate::values::{BallNumber, PlayerId};

/// Balls drawn after a card completed its figure from which a claim counts as late.
pub const LATE_CLAIM_BALLS: u32 = 3;

/// How a player behaved during one game, for the session awards.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct Conduct {
    pub wrong_claims: u32,
    pub corrected_numbers: u32,
    pub late_claims: u32,
    pub released_cards: u32,
    pub unmarked_numbers: u32,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub(crate) struct ConductBook {
    players: BTreeMap<PlayerId, Conduct>,
}

impl ConductBook {
    pub fn of(&mut self, player: PlayerId) -> &mut Conduct {
        self.players.entry(player).or_default()
    }

    pub fn into_map(self) -> BTreeMap<PlayerId, Conduct> {
        self.players
    }
}

pub(crate) fn is_late_claim(card: &Card, figure: Figure, history: &[BallNumber]) -> bool {
    let mut drawn = NumberSet::EMPTY;
    for (balls, ball) in (1u32..).zip(history) {
        drawn.insert(*ball);
        if figure_complete(card, figure, drawn) {
            let total = u32::try_from(history.len()).unwrap_or(u32::MAX);
            return total - balls >= LATE_CLAIM_BALLS;
        }
    }
    false
}
