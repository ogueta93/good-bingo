use std::collections::{BTreeMap, BTreeSet};

use crate::card::{Card, CardOrigin};
use crate::claims::{Claim, ClaimBook, ClaimId, Figure};
use crate::conduct::{Conduct, ConductBook, is_late_claim};
use crate::drum::{DrawnBall, Drum};
use crate::errors::SessionError;
use crate::marks::Marks;
use crate::number_set::NumberSet;
use crate::prizes::{self, Settlement, Winner};
use crate::probability::{WinProbabilities, WinProbabilityEstimator};
use crate::progress::Progress;
use crate::random::RandomSource;
use crate::session::SessionConfig;
use crate::values::{BallNumber, CardId, GameNumber, Money, PlayerId};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GamePhase {
    CardSelection,
    Drawing,
    Paused,
    Finished,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct MarkCorrection {
    pub unmarked: NumberSet,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlayedCard {
    pub id: CardId,
    pub holder: PlayerId,
    pub card: Card,
    pub origin: CardOrigin,
    pub on_paper: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Claimant {
    Player(PlayerId),
    Host,
}

#[derive(Debug, Clone)]
pub(crate) struct Game {
    number: GameNumber,
    phase: GamePhase,
    config: Option<SessionConfig>,
    cards: BTreeMap<CardId, PlayedCard>,
    drum: Drum,
    marks: Marks,
    claims: ClaimBook,
    prize_pool: Money,
    extra_pot: Money,
    line_winners: Vec<Winner>,
    bingo_winners: Vec<Winner>,
    settlement: Option<Settlement>,
    conduct: ConductBook,
    resting: BTreeSet<PlayerId>,
}

impl Game {
    pub fn new(number: GameNumber) -> Self {
        Self {
            number,
            phase: GamePhase::CardSelection,
            config: None,
            cards: BTreeMap::new(),
            drum: Drum::default(),
            marks: Marks::default(),
            claims: ClaimBook::default(),
            prize_pool: Money::ZERO,
            extra_pot: Money::ZERO,
            line_winners: Vec::new(),
            bingo_winners: Vec::new(),
            settlement: None,
            conduct: ConductBook::default(),
            resting: BTreeSet::new(),
        }
    }

    pub fn extra_pot(&self) -> Money {
        self.extra_pot
    }

    pub fn number(&self) -> GameNumber {
        self.number
    }

    pub fn phase(&self) -> GamePhase {
        self.phase
    }

    pub fn is_in_play(&self) -> bool {
        matches!(self.phase, GamePhase::Drawing | GamePhase::Paused)
    }

    pub fn config(&self) -> Option<SessionConfig> {
        self.config
    }

    pub fn cards(&self) -> impl Iterator<Item = &PlayedCard> {
        self.cards.values()
    }

    pub fn drum(&self) -> &Drum {
        &self.drum
    }

    pub fn has_pending_claims(&self) -> bool {
        self.claims.has_pending()
    }

    pub fn claims(&self) -> &[Claim] {
        self.claims.claims()
    }

    pub fn is_open(&self, figure: Figure) -> bool {
        self.claims.is_open(figure)
    }

    pub fn prize_pool(&self) -> Money {
        self.prize_pool
    }

    pub fn card_takings(&self) -> Money {
        self.prize_pool - self.extra_pot
    }

    pub fn settlement(&self) -> Option<&Settlement> {
        self.settlement.as_ref()
    }

    pub fn conduct(&self) -> BTreeMap<PlayerId, Conduct> {
        self.conduct.clone().into_map()
    }

    pub fn resting(&self) -> &BTreeSet<PlayerId> {
        &self.resting
    }

    pub fn note_release(&mut self, player: PlayerId) {
        self.conduct.of(player).released_cards += 1;
    }

    pub fn start(
        &mut self,
        config: SessionConfig,
        cards: Vec<PlayedCard>,
        extra_pot: Money,
        resting: BTreeSet<PlayerId>,
    ) -> Result<Money, SessionError> {
        self.ensure_phase(GamePhase::CardSelection)?;
        if cards.is_empty() {
            return Err(SessionError::NoCardsSold);
        }
        self.prize_pool = config.price().times(cards.len() as u64) + extra_pot;
        self.extra_pot = extra_pot;
        self.cards = cards
            .into_iter()
            .map(|played| (played.id, played))
            .collect();
        self.config = Some(config);
        self.resting = resting;
        self.phase = GamePhase::Drawing;
        Ok(self.prize_pool)
    }

    pub fn draw<R: RandomSource + ?Sized>(
        &mut self,
        random: &mut R,
    ) -> Result<DrawnBall, SessionError> {
        match self.phase {
            GamePhase::Drawing if self.claims.has_pending() => Err(SessionError::ClaimsPending),
            GamePhase::Drawing => self.drum.draw(random),
            GamePhase::Paused => Err(SessionError::GamePaused),
            _ => Err(SessionError::InvalidSessionState),
        }
    }

    pub fn pause(&mut self) -> Result<(), SessionError> {
        self.ensure_phase(GamePhase::Drawing)?;
        self.phase = GamePhase::Paused;
        Ok(())
    }

    pub fn resume(&mut self) -> Result<(), SessionError> {
        self.ensure_phase(GamePhase::Paused)?;
        self.phase = GamePhase::Drawing;
        Ok(())
    }

    pub fn mark(
        &mut self,
        player: PlayerId,
        id: CardId,
        number: BallNumber,
    ) -> Result<(), SessionError> {
        self.ensure_in_play()?;
        let played = self.owned_digital_card(player, id, SessionError::PhysicalCardNotMarkable)?;
        let card = played.card.clone();
        self.claims.ensure_not_under_review(id)?;
        self.marks.mark(id, &card, number)
    }

    pub fn unmark(
        &mut self,
        player: PlayerId,
        id: CardId,
        number: BallNumber,
    ) -> Result<(), SessionError> {
        self.ensure_in_play()?;
        self.owned_digital_card(player, id, SessionError::PhysicalCardNotMarkable)?;
        self.claims.ensure_not_under_review(id)?;
        if self.marks.of(id).contains(number) {
            self.conduct.of(player).unmarked_numbers += 1;
        }
        self.marks.unmark(id, number);
        Ok(())
    }

    pub fn marks_of(&self, id: CardId) -> NumberSet {
        self.marks.of(id)
    }

    pub fn claim(
        &mut self,
        claimant: Claimant,
        id: CardId,
        figure: Figure,
    ) -> Result<Claim, SessionError> {
        self.ensure_in_play()?;
        self.claims.ensure_claimable(figure)?;
        let played = match claimant {
            Claimant::Player(player) => {
                self.owned_digital_card(player, id, SessionError::HostOnlyClaim)?
            }
            Claimant::Host => self.played(id)?,
        };
        let holder = played.holder;
        let correct = figure_complete(&played.card, figure, self.drum.drawn());
        let late = correct && is_late_claim(&played.card, figure, self.drum.history());
        let claim = self.claims.submit(
            id,
            holder,
            figure,
            self.drum.position(),
            correct,
            self.marks.of(id),
        )?;
        if let Claimant::Player(player) = claimant {
            let conduct = self.conduct.of(player);
            conduct.wrong_claims += u32::from(!correct);
            conduct.late_claims += u32::from(late);
        }
        Ok(claim)
    }

    pub fn reject_claim(&mut self, id: ClaimId) -> Result<(Claim, MarkCorrection), SessionError> {
        self.ensure_in_play()?;
        let claim = self.claims.reject(id)?;
        let correction = self.correct_marks(claim.card)?;
        self.conduct.of(claim.player).corrected_numbers +=
            u32::try_from(correction.unmarked.len()).unwrap_or(u32::MAX);
        Ok((claim, correction))
    }

    fn correct_marks(&mut self, id: CardId) -> Result<MarkCorrection, SessionError> {
        let played = self.played(id)?;
        if played.on_paper {
            return Ok(MarkCorrection::default());
        }
        let current = self.marks.of(id);
        let kept = current.intersection(self.drum.drawn());
        self.marks.replace(id, kept);
        Ok(MarkCorrection {
            unmarked: current.difference(kept),
        })
    }

    pub fn suggested_winners(&self, figure: Figure) -> Vec<ClaimId> {
        self.claims.suggested_winners(figure)
    }

    pub fn resolve(
        &mut self,
        figure: Figure,
        selected: &[ClaimId],
    ) -> Result<Vec<Claim>, SessionError> {
        if !self.is_in_play() {
            return Err(SessionError::InvalidSessionState);
        }
        let winners = self.claims.resolve(figure, selected)?;
        let winner_cards: Vec<Winner> = winners
            .iter()
            .map(|claim| (claim.card, claim.player))
            .collect();
        match figure {
            Figure::Line => self.line_winners = winner_cards,
            Figure::Bingo => {
                self.bingo_winners = winner_cards;
                self.settle();
                self.phase = GamePhase::Finished;
            }
        }
        Ok(winners)
    }

    pub fn correct_winners(
        &mut self,
        line: &[CardId],
        bingo: &[CardId],
    ) -> Result<&Settlement, SessionError> {
        self.ensure_phase(GamePhase::Finished)?;
        if bingo.is_empty() {
            return Err(SessionError::NoWinnersSelected);
        }
        let line_winners = self.complete_winners(line, Figure::Line)?;
        let bingo_winners = self.complete_winners(bingo, Figure::Bingo)?;
        self.line_winners = line_winners;
        self.bingo_winners = bingo_winners;
        self.settle();
        self.settlement
            .as_ref()
            .ok_or(SessionError::InvalidSessionState)
    }

    pub fn card_progress(&self, id: CardId) -> Result<Progress, SessionError> {
        Ok(Progress::of_card(&self.played(id)?.card, self.drum.drawn()))
    }

    pub fn player_progress(&self, player: PlayerId) -> Progress {
        Progress::best(
            self.cards
                .values()
                .filter(|played| played.holder == player)
                .map(|played| Progress::of_card(&played.card, self.drum.drawn())),
        )
    }

    pub fn win_probabilities<R: RandomSource + ?Sized>(
        &self,
        estimator: &WinProbabilityEstimator,
        random: &mut R,
    ) -> Result<WinProbabilities, SessionError> {
        self.ensure_in_play()?;
        let cards: Vec<(PlayerId, &Card)> = self
            .cards
            .values()
            .map(|played| (played.holder, &played.card))
            .collect();
        Ok(estimator.estimate(
            &cards,
            self.drum.drawn(),
            self.drum.remaining(),
            self.claims.is_open(Figure::Line),
            random,
        ))
    }

    fn settle(&mut self) {
        if let Some(config) = self.config {
            self.settlement = Some(prizes::settle(
                self.prize_pool,
                config.distribution(),
                config.rounding(),
                &self.line_winners,
                &self.bingo_winners,
            ));
        }
    }

    fn complete_winners(
        &self,
        cards: &[CardId],
        figure: Figure,
    ) -> Result<Vec<Winner>, SessionError> {
        let unique: BTreeSet<CardId> = cards.iter().copied().collect();
        unique
            .into_iter()
            .map(|id| {
                let played = self.cards.get(&id).ok_or(SessionError::InvalidWinner(id))?;
                let drawn = self.drum.drawn();
                if figure_complete(&played.card, figure, drawn) {
                    Ok((id, played.holder))
                } else {
                    Err(SessionError::InvalidWinner(id))
                }
            })
            .collect()
    }

    fn owned_digital_card(
        &self,
        player: PlayerId,
        id: CardId,
        paper_error: SessionError,
    ) -> Result<&PlayedCard, SessionError> {
        let played = self
            .cards
            .get(&id)
            .filter(|played| played.holder == player)
            .ok_or(SessionError::CardNotOwned(id))?;
        if played.on_paper {
            return Err(paper_error);
        }
        Ok(played)
    }

    fn played(&self, id: CardId) -> Result<&PlayedCard, SessionError> {
        self.cards.get(&id).ok_or(SessionError::UnknownCard(id))
    }

    fn ensure_phase(&self, expected: GamePhase) -> Result<(), SessionError> {
        if self.phase == expected {
            Ok(())
        } else {
            Err(SessionError::InvalidSessionState)
        }
    }

    fn ensure_in_play(&self) -> Result<(), SessionError> {
        if self.is_in_play() {
            Ok(())
        } else {
            Err(SessionError::InvalidSessionState)
        }
    }
}

pub(crate) fn figure_complete(card: &Card, figure: Figure, numbers: NumberSet) -> bool {
    match figure {
        Figure::Line => card.rows().iter().any(|row| row.is_subset_of(numbers)),
        Figure::Bingo => card.numbers().is_subset_of(numbers),
    }
}
