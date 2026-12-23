use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};

use crate::claims::Figure;
use crate::conduct::Conduct;
use crate::random::{RandomSource, shuffle};
use crate::stats::{GameBalls, GameRecord, PlayerStats, SessionLedger};
use crate::values::{CardId, Money, PlayerId};

pub const GALA_AWARDS: usize = 8;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum AwardKind {
    PencilSharpener,
    CardRoyalty,
    Patron,
    Charity,
    Octopus,
    Sniper,
    LoyalJinx,
    Speedy,
    Patience,
    OfficialJinx,
    HotStreak,
    SharingIsCaring,
    Gambler,
    Scrooge,
    PotHunter,
    CursedCard,
    Pinocchio,
    Myopic,
    Siesta,
    Indecisive,
    CoffeeBreak,
    NervousFinger,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AwardFigure {
    Count(u32),
    Amount(Money),
    Balls(u32),
    /// Amount won for every unit spent, in tenths.
    TimesTenths(u32),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Award {
    pub kind: AwardKind,
    pub winners: Vec<PlayerId>,
    pub figure: AwardFigure,
    pub card: Option<CardId>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PodiumPlace {
    pub player: PlayerId,
    pub won: Money,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Gala {
    pub awards: Vec<Award>,
    pub podium: Vec<PodiumPlace>,
}

const PODIUM_PLACES: usize = 3;
const JINX_RUN: u64 = 3;
const HOT_RUN: u64 = 2;
const CURSED_CARD_GAMES: u32 = 3;
const INDECISIVE_RELEASES: u64 = 2;
const NERVOUS_UNMARKS: u64 = 3;

impl SessionLedger {
    pub fn gala<R: RandomSource + ?Sized>(&self, random: &mut R) -> Option<Gala> {
        if self.records().is_empty() {
            return None;
        }
        let mut awards = self.awards();
        shuffle(&mut awards, random);
        awards.truncate(GALA_AWARDS);
        Some(Gala {
            awards,
            podium: self
                .player_ranking_by_amount()
                .into_iter()
                .filter(|stats| stats.total_won > Money::ZERO)
                .take(PODIUM_PLACES)
                .map(|stats| PodiumPlace {
                    player: stats.player,
                    won: stats.total_won,
                })
                .collect(),
        })
    }

    /// Every award that has a winner, in catalogue order.
    pub fn awards(&self) -> Vec<Award> {
        let stats = self.player_stats();
        let highlights = self.game_highlights();
        [
            count_award(
                AwardKind::PencilSharpener,
                per_player(&stats, |player| u64::from(player.lines_won)),
                1,
            ),
            count_award(
                AwardKind::CardRoyalty,
                per_player(&stats, |player| u64::from(player.bingos_won)),
                1,
            ),
            self.patron(&stats),
            charity(&stats),
            count_award(AwardKind::Octopus, self.most_cards_in_a_game(), 2),
            sniper(&stats),
            self.loyal_jinx(&stats),
            self.bingo_of(AwardKind::Speedy, highlights.fastest)
                .filter(|_| self.records().len() >= 2),
            self.bingo_of(AwardKind::Patience, highlights.slowest)
                .filter(|_| {
                    highlights.slowest.map(|game| game.game)
                        != highlights.fastest.map(|game| game.game)
                }),
            count_award(AwardKind::OfficialJinx, self.longest_runs(false), JINX_RUN),
            count_award(AwardKind::HotStreak, self.longest_runs(true), HOT_RUN),
            count_award(AwardKind::SharingIsCaring, self.shared_prizes(), 1),
            self.gambler(&stats),
            self.scrooge(&stats),
            self.pot_hunter(&stats),
            self.cursed_card(),
            count_award(
                AwardKind::Pinocchio,
                self.conduct_sum(|c| c.wrong_claims),
                1,
            ),
            count_award(
                AwardKind::Myopic,
                self.conduct_sum(|c| c.corrected_numbers),
                1,
            ),
            count_award(AwardKind::Siesta, self.conduct_sum(|c| c.late_claims), 1),
            count_award(
                AwardKind::Indecisive,
                self.conduct_sum(|c| c.released_cards),
                INDECISIVE_RELEASES,
            ),
            count_award(AwardKind::CoffeeBreak, self.games_rested(), 1),
            count_award(
                AwardKind::NervousFinger,
                self.conduct_sum(|c| c.unmarked_numbers),
                NERVOUS_UNMARKS,
            ),
        ]
        .into_iter()
        .flatten()
        .collect()
    }

    fn patron(&self, stats: &[PlayerStats]) -> Option<Award> {
        let leaders = leaders(per_player(stats, |player| player.total_spent.cents()), 1)?;
        (stats.len() >= 2).then(|| {
            award(AwardKind::Patron, leaders, |value| {
                AwardFigure::Amount(Money::from_cents(value))
            })
        })
    }

    fn gambler(&self, stats: &[PlayerStats]) -> Option<Award> {
        let leaders = leaders(
            per_player(stats, |player| u64::from(player.cards_played)),
            1,
        )?;
        (stats.len() >= 2).then(|| award(AwardKind::Gambler, leaders, count_figure))
    }

    fn most_cards_in_a_game(&self) -> BTreeMap<PlayerId, u64> {
        let mut most: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for record in self.records() {
            for (player, cards) in cards_per_player(record) {
                let entry = most.entry(player).or_default();
                *entry = (*entry).max(cards);
            }
        }
        most
    }

    fn loyal_jinx(&self, stats: &[PlayerStats]) -> Option<Award> {
        let games = u32::try_from(self.records().len()).unwrap_or(u32::MAX);
        let winners: Vec<PlayerId> = stats
            .iter()
            .filter(|player| player.games_played == games && player.total_won == Money::ZERO)
            .map(|player| player.player)
            .collect();
        (games >= 2 && !winners.is_empty()).then_some(Award {
            kind: AwardKind::LoyalJinx,
            winners,
            figure: AwardFigure::Count(games),
            card: None,
        })
    }

    fn bingo_of(&self, kind: AwardKind, game: Option<GameBalls>) -> Option<Award> {
        let game = game?;
        let record = self
            .records()
            .iter()
            .find(|record| record.number == game.game)?;
        let winners: BTreeSet<PlayerId> = record
            .payouts
            .iter()
            .filter(|payout| payout.figure == Figure::Bingo)
            .map(|payout| payout.player)
            .collect();
        (!winners.is_empty()).then(|| Award {
            kind,
            winners: winners.into_iter().collect(),
            figure: AwardFigure::Balls(game.balls),
            card: None,
        })
    }

    /// Longest run of consecutive played games with a prize (`winning`) or without one.
    fn longest_runs(&self, winning: bool) -> BTreeMap<PlayerId, u64> {
        let mut current: BTreeMap<PlayerId, u64> = BTreeMap::new();
        let mut longest: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for record in self.records() {
            let prized: BTreeSet<PlayerId> =
                record.payouts.iter().map(|payout| payout.player).collect();
            for player in cards_per_player(record).into_keys() {
                let run = current.entry(player).or_default();
                *run = if prized.contains(&player) == winning {
                    *run + 1
                } else {
                    0
                };
                let best = longest.entry(player).or_default();
                *best = (*best).max(*run);
            }
        }
        longest
    }

    fn shared_prizes(&self) -> BTreeMap<PlayerId, u64> {
        let mut shared: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for record in self.records() {
            for figure in [Figure::Line, Figure::Bingo] {
                let winners: BTreeSet<PlayerId> = record
                    .payouts
                    .iter()
                    .filter(|payout| payout.figure == figure)
                    .map(|payout| payout.player)
                    .collect();
                if winners.len() > 1 {
                    for player in winners {
                        *shared.entry(player).or_default() += 1;
                    }
                }
            }
        }
        shared
    }

    fn scrooge(&self, stats: &[PlayerStats]) -> Option<Award> {
        let someone_played_more = self
            .records()
            .iter()
            .any(|record| cards_per_player(record).values().any(|cards| *cards > 1));
        let single_carders = stats
            .iter()
            .filter(|player| player.games_played >= 2 && player.cards_played == player.games_played)
            .map(|player| (player.player, u64::from(player.games_played)));
        let leaders = leaders(single_carders, 2)?;
        someone_played_more.then(|| award(AwardKind::Scrooge, leaders, count_figure))
    }

    fn pot_hunter(&self, stats: &[PlayerStats]) -> Option<Award> {
        let biggest = stats.iter().filter_map(|player| {
            self.player_highlights(player.player)
                .biggest_prize
                .map(|prize| (player.player, prize.cents()))
        });
        let leaders = leaders(biggest, 1)?;
        Some(award(AwardKind::PotHunter, leaders, |value| {
            AwardFigure::Amount(Money::from_cents(value))
        }))
    }

    fn cursed_card(&self) -> Option<Award> {
        let card = self
            .card_stats()
            .into_iter()
            .filter(|card| card.prizes_won() == 0 && card.games_played >= CURSED_CARD_GAMES)
            .min_by_key(|card| (Reverse(card.games_played), card.card))?;
        let mut holders: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for (_, player) in self
            .records()
            .iter()
            .flat_map(|record| &record.cards)
            .filter(|(id, _)| *id == card.card)
        {
            *holders.entry(*player).or_default() += 1;
        }
        let (winners, _) = leaders(holders, 1)?;
        Some(Award {
            kind: AwardKind::CursedCard,
            winners,
            figure: AwardFigure::Count(card.games_played),
            card: Some(card.card),
        })
    }

    fn conduct_sum(&self, fact: fn(&Conduct) -> u32) -> BTreeMap<PlayerId, u64> {
        let mut sums: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for (player, conduct) in self.records().iter().flat_map(|record| &record.conduct) {
            *sums.entry(*player).or_default() += u64::from(fact(conduct));
        }
        sums
    }

    fn games_rested(&self) -> BTreeMap<PlayerId, u64> {
        let mut rested: BTreeMap<PlayerId, u64> = BTreeMap::new();
        for player in self.records().iter().flat_map(|record| &record.resting) {
            *rested.entry(*player).or_default() += 1;
        }
        rested
    }
}

fn charity(stats: &[PlayerStats]) -> Option<Award> {
    let losses = stats.iter().filter_map(|player| {
        let balance = player.net_balance().cents();
        (balance < 0).then_some((player.player, balance.unsigned_abs()))
    });
    let leaders = leaders(losses, 1)?;
    Some(award(AwardKind::Charity, leaders, |value| {
        AwardFigure::Amount(Money::from_cents(value))
    }))
}

fn sniper(stats: &[PlayerStats]) -> Option<Award> {
    let ratio = |player: &PlayerStats| (player.total_won.cents(), player.total_spent.cents());
    let candidates: Vec<&PlayerStats> = stats
        .iter()
        .filter(|player| player.total_won > player.total_spent && player.total_spent > Money::ZERO)
        .collect();
    let best = candidates.iter().copied().max_by(|a, b| {
        let ((won_a, spent_a), (won_b, spent_b)) = (ratio(a), ratio(b));
        (u128::from(won_a) * u128::from(spent_b)).cmp(&(u128::from(won_b) * u128::from(spent_a)))
    })?;
    let (best_won, best_spent) = ratio(best);
    let winners = candidates
        .iter()
        .filter(|player| {
            let (won, spent) = ratio(player);
            u128::from(won) * u128::from(best_spent) == u128::from(best_won) * u128::from(spent)
        })
        .map(|player| player.player)
        .collect();
    let tenths = (best_won * 10 + best_spent / 2) / best_spent;
    Some(Award {
        kind: AwardKind::Sniper,
        winners,
        figure: AwardFigure::TimesTenths(u32::try_from(tenths).unwrap_or(u32::MAX)),
        card: None,
    })
}

fn cards_per_player(record: &GameRecord) -> BTreeMap<PlayerId, u64> {
    let mut cards: BTreeMap<PlayerId, u64> = BTreeMap::new();
    for (_, player) in &record.cards {
        *cards.entry(*player).or_default() += 1;
    }
    cards
}

fn per_player(stats: &[PlayerStats], value: impl Fn(&PlayerStats) -> u64) -> Vec<(PlayerId, u64)> {
    stats
        .iter()
        .map(|player| (player.player, value(player)))
        .collect()
}

/// The players sharing the highest value, when it reaches the minimum.
fn leaders(
    values: impl IntoIterator<Item = (PlayerId, u64)>,
    minimum: u64,
) -> Option<(Vec<PlayerId>, u64)> {
    let values: BTreeMap<PlayerId, u64> = values.into_iter().collect();
    let best = values.values().copied().max()?;
    (best >= minimum).then(|| {
        let winners = values
            .into_iter()
            .filter(|(_, value)| *value == best)
            .map(|(player, _)| player)
            .collect();
        (winners, best)
    })
}

fn count_figure(value: u64) -> AwardFigure {
    AwardFigure::Count(u32::try_from(value).unwrap_or(u32::MAX))
}

fn award(
    kind: AwardKind,
    (winners, value): (Vec<PlayerId>, u64),
    figure: impl Fn(u64) -> AwardFigure,
) -> Award {
    Award {
        kind,
        winners,
        figure: figure(value),
        card: None,
    }
}

fn count_award(
    kind: AwardKind,
    values: impl IntoIterator<Item = (PlayerId, u64)>,
    minimum: u64,
) -> Option<Award> {
    leaders(values, minimum).map(|leaders| award(kind, leaders, count_figure))
}

#[cfg(test)]
mod tests;
