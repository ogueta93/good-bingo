use proptest::prelude::*;

use super::*;

fn euros(cents: u64) -> Money {
    Money::from_cents(cents)
}

fn distribution(line: u8, bingo: u8) -> PrizeDistribution {
    PrizeDistribution::new(
        Percentage::new(line).unwrap(),
        Percentage::new(bingo).unwrap(),
    )
    .unwrap()
}

fn winners(count: u32, first_card: u32) -> Vec<Winner> {
    (0..count)
        .map(|offset| {
            (
                CardId::new(first_card + offset),
                PlayerId::new(first_card + offset),
            )
        })
        .collect()
}

fn paid(settlement: &Settlement, figure: Figure) -> Vec<Money> {
    settlement
        .payouts
        .iter()
        .filter(|payout| payout.figure == figure)
        .map(|payout| payout.amount)
        .collect()
}

#[test]
fn distribution_above_100_is_rejected() {
    let result = PrizeDistribution::new(Percentage::new(40).unwrap(), Percentage::new(70).unwrap());
    assert_eq!(result, Err(SessionError::InvalidDistribution));
}

#[test]
fn percentages_are_applied() {
    let settlement = settle(
        euros(10_000),
        distribution(20, 70),
        &winners(1, 1),
        &winners(1, 2),
    );
    assert_eq!(paid(&settlement, Figure::Line), vec![euros(2_000)]);
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(7_000)]);
    assert_eq!(settlement.host_share, euros(1_000));
}

#[test]
fn percentage_rounding_goes_to_the_host() {
    let settlement = settle(
        euros(1_001),
        distribution(50, 50),
        &winners(1, 1),
        &winners(1, 2),
    );
    assert_eq!(paid(&settlement, Figure::Line), vec![euros(500)]);
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(500)]);
    assert_eq!(settlement.host_share, euros(1));
}

#[test]
fn line_is_split_between_tied_cards() {
    let settlement = settle(
        euros(10_000),
        distribution(20, 70),
        &winners(2, 1),
        &winners(1, 3),
    );
    assert_eq!(
        paid(&settlement, Figure::Line),
        vec![euros(1_000), euros(1_000)]
    );
}

#[test]
fn line_leftovers_go_to_the_bingo_prize() {
    let settlement = settle(
        euros(2_000),
        distribution(50, 50),
        &winners(3, 1),
        &winners(1, 4),
    );
    assert_eq!(paid(&settlement, Figure::Line), vec![euros(333); 3]);
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(1_001)]);
    assert_eq!(settlement.host_share, Money::ZERO);
}

#[test]
fn bingo_leftovers_go_to_the_host() {
    let settlement = settle(
        euros(1_000),
        distribution(0, 100),
        &winners(1, 1),
        &winners(3, 2),
    );
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(333); 3]);
    assert_eq!(settlement.host_share, euros(1));
}

#[test]
fn unclaimed_line_goes_to_the_bingo_prize() {
    let settlement = settle(euros(10_000), distribution(20, 70), &[], &winners(1, 1));
    assert!(paid(&settlement, Figure::Line).is_empty());
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(9_000)]);
    assert_eq!(settlement.host_share, euros(1_000));
}

#[test]
fn settlement_lists_winning_cards_with_players() {
    let settlement = settle(
        euros(10_000),
        distribution(20, 70),
        &winners(1, 1),
        &winners(1, 2),
    );
    assert_eq!(settlement.pool, euros(10_000));
    assert_eq!(
        settlement.payouts,
        vec![
            Payout {
                card: CardId::new(1),
                player: PlayerId::new(1),
                figure: Figure::Line,
                amount: euros(2_000)
            },
            Payout {
                card: CardId::new(2),
                player: PlayerId::new(2),
                figure: Figure::Bingo,
                amount: euros(7_000)
            },
        ]
    );
}

proptest! {
    #[test]
    fn settlement_always_adds_up_to_the_pool(
        pool in 0u64..10_000_000,
        line in 0u8..=100,
        bingo_ratio in 0u8..=100,
        line_winners in 0u32..10,
        bingo_winners in 0u32..10,
    ) {
        let bingo = (u16::from(100 - line) * u16::from(bingo_ratio) / 100) as u8;
        let settlement = settle(
            euros(pool),
            distribution(line, bingo),
            &winners(line_winners, 1),
            &winners(bingo_winners, 100),
        );
        let total: Money = settlement.payouts.iter().map(|payout| payout.amount).sum();
        prop_assert_eq!(total + settlement.host_share, euros(pool));
    }
}
