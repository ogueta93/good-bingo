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
        false,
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
        false,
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
        false,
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
        false,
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
        false,
        &winners(1, 1),
        &winners(3, 2),
    );
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(333); 3]);
    assert_eq!(settlement.host_share, euros(1));
}

#[test]
fn unclaimed_line_goes_to_the_bingo_prize() {
    let settlement = settle(
        euros(10_000),
        distribution(20, 70),
        false,
        &[],
        &winners(1, 1),
    );
    assert!(paid(&settlement, Figure::Line).is_empty());
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(9_000)]);
    assert_eq!(settlement.host_share, euros(1_000));
}

#[test]
fn settlement_lists_winning_cards_with_players() {
    let settlement = settle(
        euros(10_000),
        distribution(20, 70),
        false,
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

fn ana_and_bea() -> Vec<Winner> {
    let ana = PlayerId::new(1);
    let bea = PlayerId::new(2);
    vec![
        (CardId::new(1), ana),
        (CardId::new(2), ana),
        (CardId::new(3), ana),
        (CardId::new(4), bea),
    ]
}

fn amounts(settlement: &Settlement, figure: Figure) -> Vec<u64> {
    paid(settlement, figure)
        .into_iter()
        .map(Money::cents)
        .collect()
}

#[test]
fn rounding_pays_each_player_a_multiple_of_5_cents() {
    let settlement = settle(
        euros(161),
        distribution(20, 70),
        true,
        &ana_and_bea(),
        &ana_and_bea(),
    );
    assert_eq!(amounts(&settlement, Figure::Line), vec![8, 6, 6, 5]);
    assert_eq!(amounts(&settlement, Figure::Bingo), vec![28, 26, 26, 25]);
    assert_eq!(settlement.host_share, euros(17));
    assert_eq!(settlement.carry_over, euros(14));
}

#[test]
fn rounding_carries_over_the_unclaimed_split_leftovers() {
    let settlement = settle(
        euros(1_000),
        distribution(0, 100),
        true,
        &[],
        &winners(3, 1),
    );
    assert_eq!(paid(&settlement, Figure::Bingo), vec![euros(330); 3]);
    assert_eq!(settlement.host_share, Money::ZERO);
    assert_eq!(settlement.carry_over, euros(10));
}

#[test]
fn without_rounding_nothing_is_carried_over() {
    let settlement = settle(
        euros(161),
        distribution(20, 70),
        false,
        &ana_and_bea(),
        &ana_and_bea(),
    );
    assert_eq!(amounts(&settlement, Figure::Line), vec![8, 8, 8, 8]);
    assert_eq!(amounts(&settlement, Figure::Bingo), vec![28; 4]);
    assert_eq!(settlement.host_share, euros(17));
    assert_eq!(settlement.carry_over, Money::ZERO);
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
            false,
            &winners(line_winners, 1),
            &winners(bingo_winners, 100),
        );
        let total: Money = settlement.payouts.iter().map(|payout| payout.amount).sum();
        prop_assert_eq!(total + settlement.host_share, euros(pool));
        prop_assert_eq!(settlement.carry_over, Money::ZERO);
    }

    #[test]
    fn rounded_settlement_adds_up_and_pays_multiples_of_5(
        pool in 0u64..10_000_000,
        line in 0u8..=100,
        bingo_ratio in 0u8..=100,
        line_cards in proptest::collection::vec(1u32..4, 0..10),
        bingo_cards in proptest::collection::vec(1u32..4, 0..10),
    ) {
        let bingo = (u16::from(100 - line) * u16::from(bingo_ratio) / 100) as u8;
        let as_winners = |holders: &[u32], first_card: u32| -> Vec<Winner> {
            holders
                .iter()
                .enumerate()
                .map(|(index, &holder)| (CardId::new(first_card + index as u32), PlayerId::new(holder)))
                .collect()
        };
        let line_winners = as_winners(&line_cards, 1);
        let bingo_winners = as_winners(&bingo_cards, 100);
        let settlement = settle(
            euros(pool),
            distribution(line, bingo),
            true,
            &line_winners,
            &bingo_winners,
        );
        let total: Money = settlement.payouts.iter().map(|payout| payout.amount).sum();
        prop_assert_eq!(total + settlement.host_share + settlement.carry_over, euros(pool));
        for figure in [Figure::Line, Figure::Bingo] {
            for holder in 1..4 {
                let earned: u64 = settlement
                    .payouts
                    .iter()
                    .filter(|payout| payout.figure == figure && payout.player == PlayerId::new(holder))
                    .map(|payout| payout.amount.cents())
                    .sum();
                prop_assert_eq!(earned % 5, 0);
            }
        }
    }
}
