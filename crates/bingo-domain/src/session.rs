use std::collections::BTreeSet;

use crate::awards::{Award, Gala};
use crate::card::{Card, CardLayout, CardOrigin};
use crate::claims::{Claim, ClaimId, Figure};
use crate::drum::{DrawnBall, Drum};
use crate::errors::SessionError;
use crate::events::SessionEvent;
use crate::game::{Claimant, Game, GamePhase, PlayedCard};
use crate::number_set::NumberSet;
use crate::players::{CardStyle, Player, PlayerStatus, Roster};
use crate::pool::{CardPool, CardState};
use crate::prizes::{PrizeDistribution, Settlement};
use crate::probability::{WinProbabilities, WinProbabilityEstimator};
use crate::progress::Progress;
use crate::random::RandomSource;
use crate::stats::{
    CardStats, FigureLeaders, GameHighlights, GameRecord, NUMBERS, PlayerHighlights, PlayerStats,
    SessionLedger, SessionTotals,
};
use crate::values::{BallNumber, CardId, Currency, GameNumber, Money, Percentage, PlayerId};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SessionConfig {
    price: Money,
    distribution: PrizeDistribution,
    currency: Currency,
    rounding: bool,
}

impl SessionConfig {
    pub fn new(
        price: Money,
        line_percentage: u8,
        bingo_percentage: u8,
    ) -> Result<Self, SessionError> {
        if price.is_zero() {
            return Err(SessionError::InvalidPrice);
        }
        let distribution = PrizeDistribution::new(
            Percentage::new(line_percentage)?,
            Percentage::new(bingo_percentage)?,
        )?;
        Ok(Self {
            price,
            distribution,
            currency: Currency::default(),
            rounding: false,
        })
    }

    pub fn with_currency(self, currency: Currency) -> Self {
        Self { currency, ..self }
    }

    pub fn with_rounding(self, rounding: bool) -> Self {
        Self { rounding, ..self }
    }

    pub fn rounding(self) -> bool {
        self.rounding
    }

    pub fn currency(self) -> Currency {
        self.currency
    }

    pub fn price(self) -> Money {
        self.price
    }

    pub fn distribution(self) -> PrizeDistribution {
        self.distribution
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct CommandOutcome<T> {
    pub value: T,
    pub events: Vec<SessionEvent>,
}

impl<T> CommandOutcome<T> {
    fn new(value: T, events: Vec<SessionEvent>) -> Self {
        Self { value, events }
    }
}

impl CommandOutcome<()> {
    fn event(event: SessionEvent) -> Self {
        Self::new((), vec![event])
    }
}

#[derive(Debug, Clone)]
pub struct Session {
    config: SessionConfig,
    players: Roster,
    pool: CardPool,
    game: Game,
    ledger: SessionLedger,
    paid: BTreeSet<PlayerId>,
    extra_pot: Money,
    closed: bool,
    gala: Option<Gala>,
}

impl Session {
    pub fn create<R: RandomSource + ?Sized>(
        config: SessionConfig,
        series: u32,
        random: &mut R,
    ) -> Result<CommandOutcome<Session>, SessionError> {
        if series == 0 {
            return Err(SessionError::InvalidSeriesCount);
        }
        let mut pool = CardPool::default();
        let cards = pool.add_series(series, random)?;
        let session = Self {
            config,
            players: Roster::default(),
            pool,
            game: Game::new(GameNumber::FIRST),
            ledger: SessionLedger::default(),
            paid: BTreeSet::new(),
            extra_pot: Money::ZERO,
            closed: false,
            gala: None,
        };
        Ok(CommandOutcome::new(
            session,
            vec![
                SessionEvent::SessionCreated,
                SessionEvent::SeriesAdded { cards },
            ],
        ))
    }

    pub fn join(&mut self, name: &str) -> Result<CommandOutcome<PlayerId>, SessionError> {
        self.ensure_open()?;
        let id = self.players.add(name)?;
        Ok(CommandOutcome::new(
            id,
            vec![SessionEvent::PlayerJoined { player: id }],
        ))
    }

    pub fn rename(
        &mut self,
        player: PlayerId,
        name: &str,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_between_games()?;
        self.players.rename(player, name)?;
        Ok(CommandOutcome::event(SessionEvent::PlayerRenamed {
            player,
        }))
    }

    pub fn set_card_style(
        &mut self,
        player: PlayerId,
        style: CardStyle,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_between_games()?;
        self.players.set_card_style(player, style)?;
        Ok(CommandOutcome::event(SessionEvent::CardStyleChanged {
            player,
            style,
        }))
    }

    pub fn set_resting(
        &mut self,
        player: PlayerId,
        resting: bool,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        if self.game.phase() != GamePhase::CardSelection {
            return Err(SessionError::InvalidSessionState);
        }
        if resting {
            self.ensure_unpaid(player)?;
        }
        let status = if resting {
            PlayerStatus::Resting
        } else {
            PlayerStatus::Active
        };
        self.players.set_status(player, status)?;
        Ok(CommandOutcome::event(SessionEvent::PlayerRestingChanged {
            player,
            resting,
        }))
    }

    pub fn release_resting_cards(
        &mut self,
        player: PlayerId,
    ) -> Result<CommandOutcome<Vec<CardId>>, SessionError> {
        self.ensure_selection_open()?;
        if !self.players.present(player)?.is_resting() {
            return Err(SessionError::PlayerNotResting(player));
        }
        let cards = self.pool.release_all(player);
        let events = released_events(player, &cards);
        Ok(CommandOutcome::new(cards, events))
    }

    pub fn leave(&mut self, player: PlayerId) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_between_games()?;
        self.players.present(player)?;
        self.paid.remove(&player);
        let cards = self.pool.release_all(player);
        self.players.set_status(player, PlayerStatus::Left)?;
        let mut events = released_events(player, &cards);
        events.push(SessionEvent::PlayerLeft { player });
        Ok(CommandOutcome::new((), events))
    }

    pub fn change_configuration(
        &mut self,
        config: SessionConfig,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        if self.game.phase() != GamePhase::CardSelection {
            return Err(SessionError::InvalidSessionState);
        }
        self.config = config;
        Ok(CommandOutcome::event(SessionEvent::ConfigurationChanged))
    }

    pub fn set_extra_pot(&mut self, amount: Money) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_selection_open()?;
        self.extra_pot = amount;
        Ok(CommandOutcome::event(SessionEvent::ExtraPotChanged {
            amount,
        }))
    }

    pub fn add_series<R: RandomSource + ?Sized>(
        &mut self,
        count: u32,
        random: &mut R,
    ) -> Result<CommandOutcome<Vec<CardId>>, SessionError> {
        self.ensure_selection_open()?;
        if count == 0 {
            return Err(SessionError::InvalidSeriesCount);
        }
        let cards = self.pool.add_series(count, random)?;
        Ok(CommandOutcome::new(
            cards.clone(),
            vec![SessionEvent::SeriesAdded { cards }],
        ))
    }

    pub fn reserve(
        &mut self,
        player: PlayerId,
        card: CardId,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_cards_changeable(player)?;
        self.pool.reserve(player, card)?;
        Ok(CommandOutcome::event(SessionEvent::CardReserved {
            player,
            card,
        }))
    }

    pub fn quick_pick<R: RandomSource + ?Sized>(
        &mut self,
        player: PlayerId,
        count: usize,
        random: &mut R,
    ) -> Result<CommandOutcome<Vec<CardId>>, SessionError> {
        self.ensure_cards_changeable(player)?;
        let cards = self.pool.quick_pick(player, count, random)?;
        let events = cards
            .iter()
            .map(|&card| SessionEvent::CardReserved { player, card })
            .collect();
        Ok(CommandOutcome::new(cards, events))
    }

    pub fn release(
        &mut self,
        player: PlayerId,
        card: CardId,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_cards_changeable(player)?;
        self.pool.release(player, card)?;
        Ok(CommandOutcome::event(SessionEvent::CardReleased {
            player,
            card,
        }))
    }

    /// A release the player made themselves, which counts towards the session awards.
    pub fn release_own(
        &mut self,
        player: PlayerId,
        card: CardId,
    ) -> Result<CommandOutcome<()>, SessionError> {
        let outcome = self.release(player, card)?;
        self.game.note_release(player);
        Ok(outcome)
    }

    pub fn register_physical(
        &mut self,
        player: PlayerId,
        layout: CardLayout,
    ) -> Result<CommandOutcome<CardId>, SessionError> {
        self.ensure_cards_changeable(player)?;
        let card = self.pool.register_paper(player, Card::new(layout)?)?;
        Ok(CommandOutcome::new(
            card,
            vec![SessionEvent::PhysicalCardRegistered { player, card }],
        ))
    }

    pub fn set_paid(
        &mut self,
        player: PlayerId,
        paid: bool,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_selection_open()?;
        if paid {
            if self.players.present(player)?.is_resting() {
                return Err(SessionError::PlayerResting(player));
            }
            if self.pool.held_by(player).is_empty() {
                return Err(SessionError::NothingToPay(player));
            }
            self.paid.insert(player);
        } else {
            self.ensure_player(player)?;
            self.paid.remove(&player);
        }
        Ok(CommandOutcome::event(SessionEvent::PlayerPaidChanged {
            player,
            paid,
        }))
    }

    pub fn has_paid(&self, player: PlayerId) -> bool {
        self.paid.contains(&player)
    }

    pub fn correct_winners(
        &mut self,
        line: &[CardId],
        bingo: &[CardId],
    ) -> Result<CommandOutcome<Settlement>, SessionError> {
        self.ensure_open()?;
        let settlement = self.game.correct_winners(line, bingo)?.clone();
        let events = self.record_correction();
        Ok(CommandOutcome::new(settlement, events))
    }

    pub fn start_drawing(&mut self) -> Result<CommandOutcome<Money>, SessionError> {
        self.ensure_open()?;
        if self.game.phase() == GamePhase::CardSelection && self.paid.is_empty() {
            return Err(SessionError::NoPlayersPaid);
        }
        let played = self.played_cards()?;
        let resting = self
            .players
            .all_present()
            .filter(|player| player.is_resting())
            .map(|player| player.id)
            .collect();
        let pool = self
            .game
            .start(self.config, played, self.extra_pot, resting)?;
        self.extra_pot = Money::ZERO;
        Ok(CommandOutcome::new(
            pool,
            vec![SessionEvent::DrawingStarted {
                game: self.game.number(),
                pool,
            }],
        ))
    }

    pub fn draw<R: RandomSource + ?Sized>(
        &mut self,
        random: &mut R,
    ) -> Result<CommandOutcome<DrawnBall>, SessionError> {
        self.ensure_open()?;
        let ball = self.game.draw(random)?;
        Ok(CommandOutcome::new(
            ball,
            vec![SessionEvent::BallDrawn { ball }],
        ))
    }

    pub fn pause(&mut self) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        self.game.pause()?;
        Ok(CommandOutcome::event(SessionEvent::GamePaused))
    }

    pub fn resume(&mut self) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        self.game.resume()?;
        Ok(CommandOutcome::event(SessionEvent::GameResumed))
    }

    pub fn mark(
        &mut self,
        player: PlayerId,
        card: CardId,
        number: BallNumber,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        self.game.mark(player, card, number)?;
        Ok(CommandOutcome::event(SessionEvent::NumberMarked {
            card,
            number,
        }))
    }

    pub fn unmark(
        &mut self,
        player: PlayerId,
        card: CardId,
        number: BallNumber,
    ) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        self.game.unmark(player, card, number)?;
        Ok(CommandOutcome::event(SessionEvent::NumberUnmarked {
            card,
            number,
        }))
    }

    pub fn claim(
        &mut self,
        player: PlayerId,
        card: CardId,
        figure: Figure,
    ) -> Result<CommandOutcome<Claim>, SessionError> {
        self.submit_claim(Claimant::Player(player), card, figure)
    }

    pub fn claim_as_host(
        &mut self,
        card: CardId,
        figure: Figure,
    ) -> Result<CommandOutcome<Claim>, SessionError> {
        self.submit_claim(Claimant::Host, card, figure)
    }

    pub fn reject_claim(&mut self, id: ClaimId) -> Result<CommandOutcome<Claim>, SessionError> {
        self.ensure_open()?;
        let (claim, correction) = self.game.reject_claim(id)?;
        let card = claim.card;
        let mut events = vec![SessionEvent::ClaimRejected {
            claim: claim.clone(),
        }];
        events.extend(
            correction
                .unmarked
                .iter()
                .map(|number| SessionEvent::NumberUnmarked { card, number }),
        );
        Ok(CommandOutcome::new(claim, events))
    }

    pub fn resolve(
        &mut self,
        figure: Figure,
        selected: &[ClaimId],
    ) -> Result<CommandOutcome<Vec<Claim>>, SessionError> {
        self.ensure_open()?;
        let winners = self.game.resolve(figure, selected)?;
        let mut events = vec![SessionEvent::FigureResolved {
            figure,
            winners: winners.clone(),
        }];
        if let (Some(record), Some(settlement)) = (
            GameRecord::of_finished(&self.game),
            self.game.settlement().cloned(),
        ) {
            events.push(SessionEvent::GameFinished {
                game: record.number,
                settlement,
            });
            self.ledger.append(record);
        }
        Ok(CommandOutcome::new(winners, events))
    }

    pub fn open_next_game(&mut self) -> Result<CommandOutcome<GameNumber>, SessionError> {
        self.ensure_open()?;
        if self.game.phase() != GamePhase::Finished {
            return Err(SessionError::InvalidSessionState);
        }
        let next = self.game.number().next();
        self.extra_pot = self
            .game
            .settlement()
            .map_or(Money::ZERO, |settlement| settlement.carry_over);
        self.game = Game::new(next);
        self.paid.clear();
        Ok(CommandOutcome::new(
            next,
            vec![SessionEvent::NextGameOpened { game: next }],
        ))
    }

    /// Replays the game from card selection: the same number, a fresh game, payments and cards kept.
    pub fn abort_game(&mut self) -> Result<CommandOutcome<GameNumber>, SessionError> {
        self.ensure_open()?;
        if !self.game.is_in_play() {
            return Err(SessionError::InvalidSessionState);
        }
        let game = self.game.number();
        self.extra_pot = self.game.extra_pot();
        self.game = Game::new(game);
        Ok(CommandOutcome::new(
            game,
            vec![SessionEvent::GameAborted { game }],
        ))
    }

    /// Closes the session and draws its awards gala.
    pub fn close(&mut self) -> Result<CommandOutcome<()>, SessionError> {
        self.ensure_open()?;
        if self.game.is_in_play() {
            return Err(SessionError::InvalidSessionState);
        }
        self.closed = true;
        Ok(CommandOutcome::event(SessionEvent::SessionClosed))
    }

    pub fn close_with_gala<R: RandomSource + ?Sized>(
        &mut self,
        random: &mut R,
    ) -> Result<CommandOutcome<()>, SessionError> {
        if self.ledger.records().is_empty() {
            self.ensure_open()?;
            return Err(SessionError::InvalidSessionState);
        }
        let outcome = self.close()?;
        self.gala = self.ledger.gala(random);
        Ok(outcome)
    }

    pub fn gala(&self) -> Option<&Gala> {
        self.gala.as_ref()
    }

    pub fn awards(&self) -> Vec<Award> {
        self.ledger.awards()
    }

    pub fn is_closed(&self) -> bool {
        self.closed
    }

    pub fn extra_pot(&self) -> Money {
        self.extra_pot
    }

    pub fn config(&self) -> SessionConfig {
        self.config
    }

    pub fn players(&self) -> impl Iterator<Item = &Player> {
        self.players.all_present()
    }

    pub fn player(&self, player: PlayerId) -> Option<&Player> {
        self.players.any(player)
    }

    pub fn card(&self, card: CardId) -> Result<&Card, SessionError> {
        self.pool.card(card)
    }

    pub fn card_origin(&self, card: CardId) -> Result<CardOrigin, SessionError> {
        self.pool.origin(card)
    }

    pub fn is_on_paper(&self, card: CardId) -> Result<bool, SessionError> {
        self.pool.is_on_paper(card)
    }

    pub fn card_state(&self, card: CardId) -> Result<CardState, SessionError> {
        self.pool.state(card)
    }

    pub fn available_cards(&self) -> Vec<CardId> {
        self.pool.available()
    }

    pub fn cards_of(&self, player: PlayerId) -> Vec<CardId> {
        self.pool.held_by(player)
    }

    pub fn game_number(&self) -> GameNumber {
        self.game.number()
    }

    pub fn game_phase(&self) -> GamePhase {
        self.game.phase()
    }

    pub fn has_pending_claims(&self) -> bool {
        self.game.has_pending_claims()
    }

    pub fn game_cards(&self) -> impl Iterator<Item = &PlayedCard> {
        self.game.cards()
    }

    pub fn prize_pool(&self) -> Money {
        self.game.prize_pool()
    }

    pub fn drum(&self) -> &Drum {
        self.game.drum()
    }

    pub fn marks_of(&self, card: CardId) -> NumberSet {
        self.game.marks_of(card)
    }

    pub fn claims(&self) -> &[Claim] {
        self.game.claims()
    }

    pub fn is_figure_open(&self, figure: Figure) -> bool {
        self.game.is_open(figure)
    }

    pub fn suggested_winners(&self, figure: Figure) -> Vec<ClaimId> {
        self.game.suggested_winners(figure)
    }

    pub fn card_progress(&self, card: CardId) -> Result<Progress, SessionError> {
        self.game.card_progress(card)
    }

    pub fn player_progress(&self, player: PlayerId) -> Progress {
        self.game.player_progress(player)
    }

    pub fn win_probabilities<R: RandomSource + ?Sized>(
        &self,
        estimator: &WinProbabilityEstimator,
        random: &mut R,
    ) -> Result<WinProbabilities, SessionError> {
        self.game.win_probabilities(estimator, random)
    }

    pub fn settlement(&self) -> Option<&Settlement> {
        self.game.settlement()
    }

    pub fn game_records(&self) -> &[GameRecord] {
        self.ledger.records()
    }

    pub fn card_stats(&self) -> Vec<CardStats> {
        self.ledger.card_stats()
    }

    pub fn card_stats_of(&self, card: CardId) -> CardStats {
        self.ledger.card_stats_of(card)
    }

    pub fn player_stats(&self) -> Vec<PlayerStats> {
        self.ledger.player_stats()
    }

    pub fn player_stats_of(&self, player: PlayerId) -> PlayerStats {
        self.ledger.player_stats_of(player)
    }

    pub fn totals(&self) -> SessionTotals {
        self.ledger.totals()
    }

    pub fn card_ranking_by_prizes(&self) -> Vec<CardStats> {
        self.ledger.card_ranking_by_prizes()
    }

    pub fn card_ranking_by_amount(&self) -> Vec<CardStats> {
        self.ledger.card_ranking_by_amount()
    }

    pub fn player_ranking_by_prizes(&self) -> Vec<PlayerStats> {
        self.ledger.player_ranking_by_prizes()
    }

    pub fn player_ranking_by_amount(&self) -> Vec<PlayerStats> {
        self.ledger.player_ranking_by_amount()
    }

    pub fn game_highlights(&self) -> GameHighlights {
        self.ledger.game_highlights()
    }

    pub fn number_frequencies(&self) -> [u32; NUMBERS] {
        self.ledger.number_frequencies()
    }

    pub fn player_highlights(&self, player: PlayerId) -> PlayerHighlights {
        self.ledger.player_highlights(player)
    }

    pub fn figure_leaders(&self) -> FigureLeaders {
        self.ledger.figure_leaders()
    }

    fn submit_claim(
        &mut self,
        claimant: Claimant,
        card: CardId,
        figure: Figure,
    ) -> Result<CommandOutcome<Claim>, SessionError> {
        self.ensure_open()?;
        let claim = self.game.claim(claimant, card, figure)?;
        Ok(CommandOutcome::new(
            claim.clone(),
            vec![SessionEvent::ClaimSubmitted { claim }],
        ))
    }

    fn played_cards(&self) -> Result<Vec<PlayedCard>, SessionError> {
        self.pool
            .holdings()
            .into_iter()
            .filter(|(_, holder)| self.paid.contains(holder))
            .map(|(id, holder)| self.played_card(id, holder))
            .collect()
    }

    fn played_card(&self, id: CardId, holder: PlayerId) -> Result<PlayedCard, SessionError> {
        Ok(PlayedCard {
            id,
            holder,
            card: self.pool.card(id)?.clone(),
            origin: self.pool.origin(id)?,
            on_paper: self.pool.is_on_paper(id)?,
        })
    }

    fn record_correction(&mut self) -> Vec<SessionEvent> {
        if self.game.phase() != GamePhase::Finished {
            return Vec::new();
        }
        let (Some(record), Some(settlement)) = (
            GameRecord::of_finished(&self.game),
            self.game.settlement().cloned(),
        ) else {
            return Vec::new();
        };
        let game = record.number;
        self.ledger.replace_last(record);
        vec![SessionEvent::GameCorrected { game, settlement }]
    }

    fn ensure_open(&self) -> Result<(), SessionError> {
        if self.closed {
            Err(SessionError::SessionClosed)
        } else {
            Ok(())
        }
    }

    fn ensure_between_games(&self) -> Result<(), SessionError> {
        self.ensure_open()?;
        if self.game.is_in_play() {
            return Err(SessionError::InvalidSessionState);
        }
        Ok(())
    }

    fn ensure_selection_open(&self) -> Result<(), SessionError> {
        self.ensure_open()?;
        if self.game.phase() != GamePhase::CardSelection {
            return Err(SessionError::SelectionClosed);
        }
        Ok(())
    }

    fn ensure_cards_changeable(&self, player: PlayerId) -> Result<(), SessionError> {
        self.ensure_selection_open()?;
        self.ensure_player(player)?;
        self.ensure_unpaid(player)
    }

    fn ensure_unpaid(&self, player: PlayerId) -> Result<(), SessionError> {
        if self.paid.contains(&player) {
            return Err(SessionError::PlayerPaid(player));
        }
        Ok(())
    }

    fn ensure_player(&self, player: PlayerId) -> Result<(), SessionError> {
        self.players.present(player).map(|_| ())
    }
}

fn released_events(player: PlayerId, cards: &[CardId]) -> Vec<SessionEvent> {
    cards
        .iter()
        .map(|&card| SessionEvent::CardReleased { player, card })
        .collect()
}
