use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};

use crate::claims::Figure;
use crate::conduct::Conduct;
use crate::game::{Game, figure_complete};
use crate::number_set::NumberSet;
use crate::prizes::Payout;
use crate::values::{Balance, BallNumber, CardId, GameNumber, Money, PlayerId};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GameRecord {
    pub number: GameNumber,
    pub card_price: Money,
    pub prize_pool: Money,
    pub draw_history: Vec<BallNumber>,
    pub cards: Vec<(CardId, PlayerId)>,
    pub payouts: Vec<Payout>,
    pub host_share: Money,
    pub line_balls: Option<u32>,
    pub bingo_balls: Option<u32>,
    pub conduct: BTreeMap<PlayerId, Conduct>,
    pub resting: BTreeSet<PlayerId>,
}

impl GameRecord {
    pub(crate) fn of_finished(game: &Game) -> Option<Self> {
        let config = game.config()?;
        let settlement = game.settlement()?;
        Some(Self {
            number: game.number(),
            card_price: config.price(),
            prize_pool: game.card_takings(),
            draw_history: game.drum().history().to_vec(),
            cards: game
                .cards()
                .map(|played| (played.id, played.holder))
                .collect(),
            payouts: settlement.payouts.clone(),
            host_share: settlement.host_share,
            line_balls: balls_to_complete(game, &settlement.payouts, Figure::Line),
            bingo_balls: balls_to_complete(game, &settlement.payouts, Figure::Bingo),
            conduct: game.conduct(),
            resting: game.resting().clone(),
        })
    }
}

/// Balls drawn when the first winning card of the figure was complete, so corrected winners count too.
fn balls_to_complete(game: &Game, payouts: &[Payout], figure: Figure) -> Option<u32> {
    let winners: Vec<_> = game
        .cards()
        .filter(|played| {
            payouts
                .iter()
                .any(|payout| payout.figure == figure && payout.card == played.id)
        })
        .collect();
    let mut drawn = NumberSet::EMPTY;
    for (balls, ball) in (1..).zip(game.drum().history()) {
        drawn.insert(*ball);
        if winners
            .iter()
            .any(|played| figure_complete(&played.card, figure, drawn))
        {
            return Some(balls);
        }
    }
    None
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GameBalls {
    pub game: GameNumber,
    pub balls: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct GameHighlights {
    pub biggest_pool: Money,
    pub average_pool: Money,
    pub fastest: Option<GameBalls>,
    pub slowest: Option<GameBalls>,
    pub average_line_balls_tenths: Option<u32>,
    pub average_bingo_balls_tenths: Option<u32>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PlayerHighlights {
    pub position: u32,
    pub biggest_prize: Option<Money>,
    pub best_card: Option<(CardId, Money)>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FigureLeader {
    pub player: PlayerId,
    pub count: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct FigureLeaders {
    pub line: Option<FigureLeader>,
    pub bingo: Option<FigureLeader>,
}

pub const NUMBERS: usize = 90;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CardStats {
    pub card: CardId,
    pub games_played: u32,
    pub lines_won: u32,
    pub bingos_won: u32,
    pub total_won: Money,
}

impl CardStats {
    fn empty(card: CardId) -> Self {
        Self {
            card,
            games_played: 0,
            lines_won: 0,
            bingos_won: 0,
            total_won: Money::ZERO,
        }
    }

    pub fn prizes_won(&self) -> u32 {
        self.lines_won + self.bingos_won
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PlayerStats {
    pub player: PlayerId,
    pub games_played: u32,
    pub cards_played: u32,
    pub total_spent: Money,
    pub lines_won: u32,
    pub bingos_won: u32,
    pub total_won: Money,
}

impl PlayerStats {
    fn empty(player: PlayerId) -> Self {
        Self {
            player,
            games_played: 0,
            cards_played: 0,
            total_spent: Money::ZERO,
            lines_won: 0,
            bingos_won: 0,
            total_won: Money::ZERO,
        }
    }

    pub fn prizes_won(&self) -> u32 {
        self.lines_won + self.bingos_won
    }

    pub fn net_balance(&self) -> Balance {
        Balance::between(self.total_won, self.total_spent)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct SessionTotals {
    pub games_played: u32,
    pub total_pools: Money,
    pub total_prizes: Money,
    pub total_host_share: Money,
}

#[derive(Debug, Clone, Default)]
pub(crate) struct SessionLedger {
    records: Vec<GameRecord>,
}

impl SessionLedger {
    pub fn append(&mut self, record: GameRecord) {
        self.records.push(record);
    }

    pub fn replace_last(&mut self, record: GameRecord) {
        self.records.pop();
        self.records.push(record);
    }

    pub fn records(&self) -> &[GameRecord] {
        &self.records
    }

    pub fn card_stats(&self) -> Vec<CardStats> {
        let mut stats: BTreeMap<CardId, CardStats> = BTreeMap::new();
        for record in &self.records {
            for (card, _) in &record.cards {
                stats
                    .entry(*card)
                    .or_insert_with(|| CardStats::empty(*card))
                    .games_played += 1;
            }
            for payout in &record.payouts {
                let entry = stats
                    .entry(payout.card)
                    .or_insert_with(|| CardStats::empty(payout.card));
                match payout.figure {
                    Figure::Line => entry.lines_won += 1,
                    Figure::Bingo => entry.bingos_won += 1,
                }
                entry.total_won += payout.amount;
            }
        }
        stats.into_values().collect()
    }

    pub fn card_stats_of(&self, card: CardId) -> CardStats {
        self.card_stats()
            .into_iter()
            .find(|stats| stats.card == card)
            .unwrap_or_else(|| CardStats::empty(card))
    }

    pub fn player_stats(&self) -> Vec<PlayerStats> {
        let mut stats: BTreeMap<PlayerId, PlayerStats> = BTreeMap::new();
        for record in &self.records {
            let players: BTreeSet<PlayerId> =
                record.cards.iter().map(|(_, player)| *player).collect();
            for player in players {
                stats
                    .entry(player)
                    .or_insert_with(|| PlayerStats::empty(player))
                    .games_played += 1;
            }
            for (_, player) in &record.cards {
                let entry = stats
                    .entry(*player)
                    .or_insert_with(|| PlayerStats::empty(*player));
                entry.cards_played += 1;
                entry.total_spent += record.card_price;
            }
            for payout in &record.payouts {
                let entry = stats
                    .entry(payout.player)
                    .or_insert_with(|| PlayerStats::empty(payout.player));
                match payout.figure {
                    Figure::Line => entry.lines_won += 1,
                    Figure::Bingo => entry.bingos_won += 1,
                }
                entry.total_won += payout.amount;
            }
        }
        stats.into_values().collect()
    }

    pub fn player_stats_of(&self, player: PlayerId) -> PlayerStats {
        self.player_stats()
            .into_iter()
            .find(|stats| stats.player == player)
            .unwrap_or_else(|| PlayerStats::empty(player))
    }

    pub fn totals(&self) -> SessionTotals {
        self.records
            .iter()
            .fold(SessionTotals::default(), |totals, record| SessionTotals {
                games_played: totals.games_played + 1,
                total_pools: totals.total_pools + record.prize_pool,
                total_prizes: totals.total_prizes
                    + record
                        .payouts
                        .iter()
                        .map(|payout| payout.amount)
                        .sum::<Money>(),
                total_host_share: totals.total_host_share + record.host_share,
            })
    }

    pub fn card_ranking_by_prizes(&self) -> Vec<CardStats> {
        let mut ranking = self.card_stats();
        ranking.sort_by_key(|stats| (Reverse(stats.prizes_won()), stats.card));
        ranking
    }

    pub fn card_ranking_by_amount(&self) -> Vec<CardStats> {
        let mut ranking = self.card_stats();
        ranking.sort_by_key(|stats| (Reverse(stats.total_won), stats.card));
        ranking
    }

    pub fn player_ranking_by_prizes(&self) -> Vec<PlayerStats> {
        let mut ranking = self.player_stats();
        ranking.sort_by_key(|stats| (Reverse(stats.prizes_won()), stats.player));
        ranking
    }

    pub fn player_ranking_by_amount(&self) -> Vec<PlayerStats> {
        let mut ranking = self.player_stats();
        ranking.sort_by_key(|stats| (Reverse(stats.total_won), stats.player));
        ranking
    }
}

impl SessionLedger {
    pub fn game_highlights(&self) -> GameHighlights {
        let games = self.records.len() as u64;
        if games == 0 {
            return GameHighlights::default();
        }
        let total_pool: Money = self.records.iter().map(|record| record.prize_pool).sum();
        let bingo_games = || {
            self.records.iter().filter_map(|record| {
                record.bingo_balls.map(|balls| GameBalls {
                    game: record.number,
                    balls,
                })
            })
        };
        GameHighlights {
            biggest_pool: self
                .records
                .iter()
                .map(|record| record.prize_pool)
                .max()
                .unwrap_or(Money::ZERO),
            average_pool: Money::from_cents(rounded_division(total_pool.cents(), games)),
            fastest: bingo_games().min_by_key(|game| (game.balls, game.game)),
            slowest: bingo_games().min_by_key(|game| (Reverse(game.balls), game.game)),
            average_line_balls_tenths: average_tenths(
                self.records.iter().filter_map(|record| record.line_balls),
            ),
            average_bingo_balls_tenths: average_tenths(
                self.records.iter().filter_map(|record| record.bingo_balls),
            ),
        }
    }

    /// How many times each number was drawn; index 0 is number 1.
    pub fn number_frequencies(&self) -> [u32; NUMBERS] {
        let mut draws = [0; NUMBERS];
        for ball in self.records.iter().flat_map(|record| &record.draw_history) {
            draws[usize::from(ball.value()) - 1] += 1;
        }
        draws
    }

    pub fn player_highlights(&self, player: PlayerId) -> PlayerHighlights {
        let won = self.player_stats_of(player).total_won;
        let ahead = self
            .player_stats()
            .iter()
            .filter(|stats| stats.total_won > won)
            .count();
        let mut prizes: BTreeMap<(GameNumber, Figure), Money> = BTreeMap::new();
        let mut cards: BTreeMap<CardId, Money> = BTreeMap::new();
        for record in &self.records {
            for payout in record
                .payouts
                .iter()
                .filter(|payout| payout.player == player)
            {
                *prizes
                    .entry((record.number, payout.figure))
                    .or_insert(Money::ZERO) += payout.amount;
                *cards.entry(payout.card).or_insert(Money::ZERO) += payout.amount;
            }
        }
        PlayerHighlights {
            position: u32::try_from(ahead).unwrap_or(u32::MAX).saturating_add(1),
            biggest_prize: prizes.into_values().max(),
            best_card: cards
                .into_iter()
                .min_by_key(|(card, amount)| (Reverse(*amount), *card)),
        }
    }

    pub fn figure_leaders(&self) -> FigureLeaders {
        let stats = self.player_stats();
        let leader = |count: fn(&PlayerStats) -> u32| {
            stats
                .iter()
                .filter(|player| count(player) > 0)
                .min_by_key(|player| {
                    (
                        Reverse(count(player)),
                        Reverse(player.total_won),
                        player.player,
                    )
                })
                .map(|player| FigureLeader {
                    player: player.player,
                    count: count(player),
                })
        };
        FigureLeaders {
            line: leader(|player| player.lines_won),
            bingo: leader(|player| player.bingos_won),
        }
    }
}

fn rounded_division(total: u64, count: u64) -> u64 {
    (total + count / 2) / count
}

fn average_tenths(values: impl Iterator<Item = u32>) -> Option<u32> {
    let (sum, count) = values.fold((0u64, 0u64), |(sum, count), value| {
        (sum + u64::from(value), count + 1)
    });
    (count > 0).then(|| u32::try_from(rounded_division(sum * 10, count)).unwrap_or(u32::MAX))
}

#[cfg(test)]
mod tests;
