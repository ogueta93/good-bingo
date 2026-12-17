use std::collections::{BTreeMap, HashMap};

use crate::card::{Card, CardOrigin};
use crate::errors::SessionError;
use crate::number_set::NumberSet;
use crate::random::{RandomSource, shuffle};
use crate::series::Series;
use crate::values::{CardId, PlayerId, SeriesId};

pub const MAX_CARDS_PER_PLAYER: usize = 24;
const MAX_UNIQUE_SERIES_ATTEMPTS: usize = 100;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CardState {
    Available,
    Held(PlayerId),
    Withdrawn,
    Inactive,
}

#[derive(Debug, Clone)]
struct Entry {
    card: Card,
    origin: CardOrigin,
    state: CardState,
}

#[derive(Debug, Clone, Default)]
pub(crate) struct CardPool {
    entries: BTreeMap<CardId, Entry>,
    index: HashMap<NumberSet, CardId>,
    next_card: u32,
    next_series: u32,
}

impl CardPool {
    pub fn add_series<R: RandomSource + ?Sized>(
        &mut self,
        count: u32,
        random: &mut R,
    ) -> Result<Vec<CardId>, SessionError> {
        let mut added = Vec::new();
        for _ in 0..count {
            let series = self.generate_unique_series(random)?;
            self.next_series += 1;
            let origin = CardOrigin::Pool {
                series: SeriesId::new(self.next_series),
            };
            for card in series.into_cards() {
                added.push(self.insert(card, origin, CardState::Available));
            }
        }
        Ok(added)
    }

    pub fn card(&self, id: CardId) -> Result<&Card, SessionError> {
        self.entry(id).map(|entry| &entry.card)
    }

    pub fn origin(&self, id: CardId) -> Result<CardOrigin, SessionError> {
        self.entry(id).map(|entry| entry.origin)
    }

    pub fn state(&self, id: CardId) -> Result<CardState, SessionError> {
        self.entry(id).map(|entry| entry.state)
    }

    pub fn available(&self) -> Vec<CardId> {
        self.ids_where(|state| state == CardState::Available)
    }

    pub fn held_by(&self, player: PlayerId) -> Vec<CardId> {
        self.ids_where(|state| state == CardState::Held(player))
    }

    pub fn holdings(&self) -> Vec<(CardId, PlayerId)> {
        self.entries
            .iter()
            .filter_map(|(id, entry)| match entry.state {
                CardState::Held(player) => Some((*id, player)),
                _ => None,
            })
            .collect()
    }

    pub fn reserve(&mut self, player: PlayerId, id: CardId) -> Result<(), SessionError> {
        if self.state(id)? != CardState::Available {
            return Err(SessionError::CardUnavailable(id));
        }
        self.ensure_capacity(player, 1)?;
        self.set_state(id, CardState::Held(player));
        Ok(())
    }

    pub fn quick_pick<R: RandomSource + ?Sized>(
        &mut self,
        player: PlayerId,
        count: usize,
        random: &mut R,
    ) -> Result<Vec<CardId>, SessionError> {
        if count == 0 {
            return Err(SessionError::InvalidQuickPickCount);
        }
        self.ensure_capacity(player, count)?;
        let mut available = self.available();
        if available.len() < count {
            return Err(SessionError::NotEnoughAvailableCards {
                requested: count,
                available: available.len(),
            });
        }
        shuffle(&mut available, random);
        available.truncate(count);
        available.sort();
        for id in &available {
            self.set_state(*id, CardState::Held(player));
        }
        Ok(available)
    }

    pub fn release(&mut self, player: PlayerId, id: CardId) -> Result<(), SessionError> {
        let entry = self.entry(id)?;
        if entry.state != CardState::Held(player) {
            return Err(SessionError::CardNotOwned(id));
        }
        let released = if entry.origin.is_physical() {
            CardState::Inactive
        } else {
            CardState::Available
        };
        self.set_state(id, released);
        Ok(())
    }

    pub fn register_physical(
        &mut self,
        player: PlayerId,
        card: Card,
    ) -> Result<CardId, SessionError> {
        self.ensure_capacity(player, 1)?;
        let Some(&existing) = self.index.get(&card.numbers()) else {
            return Ok(self.insert(card, CardOrigin::Physical, CardState::Held(player)));
        };
        match self.state(existing)? {
            CardState::Inactive => {
                self.set_state(existing, CardState::Held(player));
                Ok(existing)
            }
            CardState::Available => {
                self.set_state(existing, CardState::Withdrawn);
                Ok(self.insert(card, CardOrigin::Physical, CardState::Held(player)))
            }
            CardState::Held(_) | CardState::Withdrawn => Err(SessionError::DuplicateCard),
        }
    }

    fn generate_unique_series<R: RandomSource + ?Sized>(
        &self,
        random: &mut R,
    ) -> Result<Series, SessionError> {
        for _ in 0..MAX_UNIQUE_SERIES_ATTEMPTS {
            let series = Series::generate(random)?;
            let is_unique = series
                .cards()
                .iter()
                .all(|card| !self.index.contains_key(&card.numbers()));
            if is_unique {
                return Ok(series);
            }
        }
        Err(SessionError::SeriesGenerationFailed)
    }

    fn insert(&mut self, card: Card, origin: CardOrigin, state: CardState) -> CardId {
        self.next_card += 1;
        let id = CardId::new(self.next_card);
        self.index.insert(card.numbers(), id);
        self.entries.insert(
            id,
            Entry {
                card,
                origin,
                state,
            },
        );
        id
    }

    fn ensure_capacity(&self, player: PlayerId, additional: usize) -> Result<(), SessionError> {
        if self.held_by(player).len() + additional > MAX_CARDS_PER_PLAYER {
            return Err(SessionError::CardLimitExceeded);
        }
        Ok(())
    }

    fn entry(&self, id: CardId) -> Result<&Entry, SessionError> {
        self.entries.get(&id).ok_or(SessionError::UnknownCard(id))
    }

    fn set_state(&mut self, id: CardId, state: CardState) {
        if let Some(entry) = self.entries.get_mut(&id) {
            entry.state = state;
        }
    }

    fn ids_where(&self, predicate: impl Fn(CardState) -> bool) -> Vec<CardId> {
        self.entries
            .iter()
            .filter(|(_, entry)| predicate(entry.state))
            .map(|(id, _)| *id)
            .collect()
    }
}
