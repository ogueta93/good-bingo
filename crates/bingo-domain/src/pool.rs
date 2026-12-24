use std::collections::{BTreeMap, HashMap};

use crate::card::{Card, CardOrigin};
use crate::errors::SessionError;
use crate::number_set::NumberSet;
use crate::random::{RandomSource, shuffle};
use crate::series::Series;
use crate::values::{CardId, PlayerId, SeriesId};

pub const MAX_CARDS_PER_PLAYER: usize = 24;
pub const MAX_SERIES: u32 = 100;
const MAX_UNIQUE_SERIES_ATTEMPTS: usize = 100;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CardState {
    Available,
    Held(PlayerId),
    Inactive,
}

#[derive(Debug, Clone)]
struct Entry {
    card: Card,
    origin: CardOrigin,
    state: CardState,
    on_paper: bool,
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
        if count == 0 || count > MAX_SERIES.saturating_sub(self.next_series) {
            return Err(SessionError::InvalidSeriesCount);
        }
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

    pub fn is_on_paper(&self, id: CardId) -> Result<bool, SessionError> {
        self.entry(id).map(|entry| entry.on_paper)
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
        self.hold(id, player, false);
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
            self.hold(*id, player, false);
        }
        Ok(available)
    }

    pub fn release(&mut self, player: PlayerId, id: CardId) -> Result<(), SessionError> {
        let entry = self.entry(id)?;
        if entry.state != CardState::Held(player) {
            return Err(SessionError::CardNotOwned(id));
        }
        let released = if entry.origin.is_paper() {
            CardState::Inactive
        } else {
            CardState::Available
        };
        if let Some(entry) = self.entries.get_mut(&id) {
            entry.state = released;
            entry.on_paper = false;
        }
        Ok(())
    }

    pub fn release_all(&mut self, player: PlayerId) -> Vec<CardId> {
        let held = self.held_by(player);
        for id in &held {
            let _ = self.release(player, *id);
        }
        held
    }

    pub fn register_paper(&mut self, player: PlayerId, card: Card) -> Result<CardId, SessionError> {
        self.ensure_capacity(player, 1)?;
        let id = match self.index.get(&card.numbers()) {
            Some(&existing) => match self.state(existing)? {
                CardState::Available | CardState::Inactive => existing,
                CardState::Held(_) => return Err(SessionError::CardHeld),
            },
            None => self.insert(card, CardOrigin::Paper, CardState::Inactive),
        };
        self.hold(id, player, true);
        Ok(id)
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
                on_paper: false,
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

    fn hold(&mut self, id: CardId, player: PlayerId, on_paper: bool) {
        if let Some(entry) = self.entries.get_mut(&id) {
            entry.state = CardState::Held(player);
            entry.on_paper = on_paper;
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
