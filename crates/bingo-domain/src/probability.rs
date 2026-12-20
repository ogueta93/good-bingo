use std::collections::{BTreeMap, BTreeSet};

use crate::card::{Card, ROWS};
use crate::number_set::NumberSet;
use crate::random::{RandomSource, shuffle};
use crate::values::{BallNumber, PlayerId};

const DEFAULT_SIMULATIONS: u32 = 10_000;

/// Percentages from 0 to 100 per player. `line` is `None` once the line is resolved.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct WinProbabilities {
    pub line: Option<BTreeMap<PlayerId, f64>>,
    pub bingo: BTreeMap<PlayerId, f64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WinProbabilityEstimator {
    simulations: u32,
}

impl Default for WinProbabilityEstimator {
    fn default() -> Self {
        Self::new(DEFAULT_SIMULATIONS)
    }
}

struct Candidate {
    player: PlayerId,
    missing_by_row: [Vec<BallNumber>; ROWS],
}

#[derive(Clone, Copy)]
struct Completion {
    line: u8,
    bingo: u8,
}

impl Candidate {
    fn new(player: PlayerId, card: &Card, drawn: NumberSet) -> Self {
        Self {
            player,
            missing_by_row: card
                .rows()
                .map(|row| row.difference(drawn).iter().collect()),
        }
    }

    fn completion(&self, positions: &[u8; 91]) -> Completion {
        let row_times = self.missing_by_row.each_ref().map(|missing| {
            missing
                .iter()
                .map(|number| positions[usize::from(number.value())])
                .max()
                .unwrap_or(0)
        });
        Completion {
            line: row_times.iter().copied().min().unwrap_or(0),
            bingo: row_times.iter().copied().max().unwrap_or(0),
        }
    }
}

impl WinProbabilityEstimator {
    pub fn new(simulations: u32) -> Self {
        Self {
            simulations: simulations.max(1),
        }
    }

    pub fn estimate<R: RandomSource + ?Sized>(
        &self,
        cards: &[(PlayerId, &Card)],
        drawn: NumberSet,
        remaining: &[BallNumber],
        line_open: bool,
        random: &mut R,
    ) -> WinProbabilities {
        let candidates: Vec<Candidate> = cards
            .iter()
            .map(|(player, card)| Candidate::new(*player, card, drawn))
            .collect();
        let empty_tally = || -> BTreeMap<PlayerId, f64> {
            candidates
                .iter()
                .map(|candidate| (candidate.player, 0.0))
                .collect()
        };
        let mut line_wins = empty_tally();
        let mut bingo_wins = empty_tally();
        if candidates.is_empty() {
            return WinProbabilities {
                line: line_open.then_some(line_wins),
                bingo: bingo_wins,
            };
        }

        let simulations = if remaining.is_empty() {
            1
        } else {
            self.simulations
        };
        let mut order = remaining.to_vec();
        let mut positions = [0u8; 91];
        let mut completions = Vec::with_capacity(candidates.len());

        for _ in 0..simulations {
            shuffle(&mut order, random);
            for (index, number) in order.iter().enumerate() {
                positions[usize::from(number.value())] = index as u8 + 1;
            }
            completions.clear();
            completions.extend(
                candidates
                    .iter()
                    .map(|candidate| candidate.completion(&positions)),
            );

            if line_open {
                award_earliest(
                    &candidates,
                    &completions,
                    |completion| completion.line,
                    &mut line_wins,
                );
            }
            award_earliest(
                &candidates,
                &completions,
                |completion| completion.bingo,
                &mut bingo_wins,
            );
        }

        WinProbabilities {
            line: line_open.then(|| to_percentages(line_wins, simulations)),
            bingo: to_percentages(bingo_wins, simulations),
        }
    }
}

fn award_earliest(
    candidates: &[Candidate],
    completions: &[Completion],
    time: impl Fn(&Completion) -> u8,
    wins: &mut BTreeMap<PlayerId, f64>,
) {
    let Some(earliest) = completions.iter().map(&time).min() else {
        return;
    };
    let winners: BTreeSet<PlayerId> = candidates
        .iter()
        .zip(completions)
        .filter(|(_, completion)| time(completion) == earliest)
        .map(|(candidate, _)| candidate.player)
        .collect();
    let share = 1.0 / winners.len() as f64;
    for player in winners {
        *wins.entry(player).or_default() += share;
    }
}

fn to_percentages(wins: BTreeMap<PlayerId, f64>, simulations: u32) -> BTreeMap<PlayerId, f64> {
    wins.into_iter()
        .map(|(player, won)| (player, won * 100.0 / f64::from(simulations)))
        .collect()
}

#[cfg(test)]
mod tests;
