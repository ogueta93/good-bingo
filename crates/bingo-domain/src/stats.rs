use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};

use crate::claims::Figure;
use crate::game::Game;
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
        })
    }
}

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

#[cfg(test)]
mod tests;
