use crate::claims::Figure;
use crate::errors::SessionError;
use crate::values::{CardId, Money, Percentage, PlayerId};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PrizeDistribution {
    line: Percentage,
    bingo: Percentage,
}

impl PrizeDistribution {
    pub fn new(line: Percentage, bingo: Percentage) -> Result<Self, SessionError> {
        if u16::from(line.value()) + u16::from(bingo.value()) > 100 {
            return Err(SessionError::InvalidDistribution);
        }
        Ok(Self { line, bingo })
    }

    pub fn line(self) -> Percentage {
        self.line
    }

    pub fn bingo(self) -> Percentage {
        self.bingo
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Payout {
    pub card: CardId,
    pub player: PlayerId,
    pub figure: Figure,
    pub amount: Money,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Settlement {
    pub pool: Money,
    pub payouts: Vec<Payout>,
    pub host_share: Money,
}

pub(crate) type Winner = (CardId, PlayerId);

pub(crate) fn settle(
    pool: Money,
    distribution: PrizeDistribution,
    line_winners: &[Winner],
    bingo_winners: &[Winner],
) -> Settlement {
    let line_prize = pool.percentage(distribution.line());
    let mut bingo_prize = pool.percentage(distribution.bingo());
    let mut host_share = pool - line_prize - bingo_prize;
    let mut payouts = Vec::new();

    if line_winners.is_empty() {
        bingo_prize += line_prize;
    } else {
        let (share, leftover) = line_prize.split(line_winners.len() as u64);
        payouts.extend(pay(line_winners, Figure::Line, share));
        bingo_prize += leftover;
    }

    if bingo_winners.is_empty() {
        host_share += bingo_prize;
    } else {
        let (share, leftover) = bingo_prize.split(bingo_winners.len() as u64);
        payouts.extend(pay(bingo_winners, Figure::Bingo, share));
        host_share += leftover;
    }

    let settlement = Settlement {
        pool,
        payouts,
        host_share,
    };
    debug_assert_eq!(
        settlement
            .payouts
            .iter()
            .map(|payout| payout.amount)
            .sum::<Money>()
            + settlement.host_share,
        pool
    );
    settlement
}

fn pay(winners: &[Winner], figure: Figure, amount: Money) -> impl Iterator<Item = Payout> + '_ {
    winners.iter().map(move |&(card, player)| Payout {
        card,
        player,
        figure,
        amount,
    })
}

#[cfg(test)]
mod tests;
