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
    pub carry_over: Money,
}

pub(crate) type Winner = (CardId, PlayerId);

const ROUNDING_STEP_CENTS: u64 = 5;

pub(crate) fn settle(
    pool: Money,
    distribution: PrizeDistribution,
    rounding: bool,
    line_winners: &[Winner],
    bingo_winners: &[Winner],
) -> Settlement {
    let line_prize = pool.percentage(distribution.line());
    let mut bingo_prize = pool.percentage(distribution.bingo());
    let mut host_share = pool - line_prize - bingo_prize;
    let mut carry_over = Money::ZERO;
    let mut payouts = Vec::new();

    if line_winners.is_empty() {
        bingo_prize += line_prize;
    } else {
        let (paid, unpaid) = share(line_winners, Figure::Line, line_prize, rounding);
        payouts.extend(paid);
        if rounding {
            carry_over += unpaid;
        } else {
            bingo_prize += unpaid;
        }
    }

    if bingo_winners.is_empty() {
        host_share += bingo_prize;
    } else {
        let (paid, unpaid) = share(bingo_winners, Figure::Bingo, bingo_prize, rounding);
        payouts.extend(paid);
        if rounding {
            carry_over += unpaid;
        } else {
            host_share += unpaid;
        }
    }

    let settlement = Settlement {
        pool,
        payouts,
        host_share,
        carry_over,
    };
    debug_assert_eq!(
        settlement
            .payouts
            .iter()
            .map(|payout| payout.amount)
            .sum::<Money>()
            + settlement.host_share
            + settlement.carry_over,
        pool
    );
    settlement
}

fn share(winners: &[Winner], figure: Figure, prize: Money, rounding: bool) -> (Vec<Payout>, Money) {
    let (per_card, leftover) = prize.split(winners.len() as u64);
    if !rounding {
        return (pay(winners, figure, per_card).collect(), leftover);
    }
    let mut payouts = Vec::new();
    let mut unpaid = leftover;
    for (player, cards) in by_player(winners) {
        let earned = per_card.times(cards.len() as u64);
        let rounded = earned.round_down_to(ROUNDING_STEP_CENTS);
        unpaid += earned - rounded;
        let (each, remainder) = rounded.split(cards.len() as u64);
        payouts.extend(cards.iter().enumerate().map(|(index, &card)| Payout {
            card,
            player,
            figure,
            amount: if index == 0 { each + remainder } else { each },
        }));
    }
    (payouts, unpaid)
}

fn by_player(winners: &[Winner]) -> Vec<(PlayerId, Vec<CardId>)> {
    let mut grouped: Vec<(PlayerId, Vec<CardId>)> = Vec::new();
    for &(card, player) in winners {
        match grouped.iter_mut().find(|(known, _)| *known == player) {
            Some((_, cards)) => cards.push(card),
            None => grouped.push((player, vec![card])),
        }
    }
    grouped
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
