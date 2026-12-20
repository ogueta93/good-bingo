use super::*;
use crate::series::Series;
use crate::test_support::SeededRandom;

fn cards(series: usize, seed: u64) -> Vec<Card> {
    let mut random = SeededRandom::new(seed);
    (0..series)
        .flat_map(|_| Series::generate(&mut random).unwrap().into_cards())
        .collect()
}

fn remaining(drawn: NumberSet) -> Vec<BallNumber> {
    NumberSet::full().difference(drawn).iter().collect()
}

fn player(id: u32) -> PlayerId {
    PlayerId::new(id)
}

fn total(probabilities: &BTreeMap<PlayerId, f64>) -> f64 {
    probabilities.values().sum()
}

#[test]
fn probabilities_add_up_to_100() {
    let cards = cards(5, 1);
    let held: Vec<(PlayerId, &Card)> = cards
        .iter()
        .enumerate()
        .map(|(index, card)| (player(index as u32 % 5 + 1), card))
        .collect();
    let drawn: NumberSet = BallNumber::all().step_by(4).collect();
    let estimate = WinProbabilityEstimator::new(2_000).estimate(
        &held,
        drawn,
        &remaining(drawn),
        true,
        &mut SeededRandom::new(2),
    );
    assert!((total(estimate.line.as_ref().unwrap()) - 100.0).abs() < 1e-6);
    assert!((total(&estimate.bingo) - 100.0).abs() < 1e-6);
}

#[test]
fn more_cards_give_a_higher_probability() {
    let cards = cards(17, 3);
    let held: Vec<(PlayerId, &Card)> = cards
        .iter()
        .take(100)
        .enumerate()
        .map(|(index, card)| {
            (
                if index < 24 {
                    player(1)
                } else {
                    player(index as u32)
                },
                card,
            )
        })
        .collect();
    let estimate = WinProbabilityEstimator::default().estimate(
        &held,
        NumberSet::EMPTY,
        &remaining(NumberSet::EMPTY),
        true,
        &mut SeededRandom::new(4),
    );
    let probability = estimate.bingo[&player(1)];
    assert!(
        (probability - 24.0).abs() < 4.0,
        "probability was {probability}"
    );
}

#[test]
fn single_completed_line_is_certain() {
    let cards = cards(1, 5);
    let held = [(player(1), &cards[0]), (player(2), &cards[1])];
    let drawn = cards[0].rows()[0];
    let estimate = WinProbabilityEstimator::new(500).estimate(
        &held,
        drawn,
        &remaining(drawn),
        true,
        &mut SeededRandom::new(6),
    );
    let line = estimate.line.unwrap();
    assert_eq!(line[&player(1)], 100.0);
    assert_eq!(line[&player(2)], 0.0);
}

#[test]
fn simultaneous_bingos_share_the_probability() {
    let cards = cards(1, 7);
    let held = [
        (player(1), &cards[0]),
        (player(2), &cards[1]),
        (player(3), &cards[2]),
    ];
    let drawn = cards[0].numbers().union(cards[1].numbers());
    let estimate = WinProbabilityEstimator::new(500).estimate(
        &held,
        drawn,
        &remaining(drawn),
        true,
        &mut SeededRandom::new(8),
    );
    assert_eq!(estimate.bingo[&player(1)], 50.0);
    assert_eq!(estimate.bingo[&player(2)], 50.0);
    assert_eq!(estimate.bingo[&player(3)], 0.0);
}

#[test]
fn resolved_line_reports_only_bingo() {
    let cards = cards(1, 9);
    let held = [(player(1), &cards[0])];
    let estimate = WinProbabilityEstimator::new(100).estimate(
        &held,
        NumberSet::EMPTY,
        &remaining(NumberSet::EMPTY),
        false,
        &mut SeededRandom::new(10),
    );
    assert!(estimate.line.is_none());
    assert_eq!(estimate.bingo[&player(1)], 100.0);
}

#[test]
fn no_cards_give_no_probabilities() {
    let estimate = WinProbabilityEstimator::new(100).estimate(
        &[],
        NumberSet::EMPTY,
        &remaining(NumberSet::EMPTY),
        true,
        &mut SeededRandom::new(11),
    );
    assert!(estimate.bingo.is_empty());
    assert!(estimate.line.unwrap().is_empty());
}

#[test]
fn own_cards_finishing_together_count_once() {
    let cards = cards(1, 12);
    let held = [
        (player(1), &cards[0]),
        (player(1), &cards[1]),
        (player(2), &cards[2]),
        (player(3), &cards[3]),
    ];
    let drawn = cards[0]
        .numbers()
        .union(cards[1].numbers())
        .union(cards[2].numbers());
    let estimate = WinProbabilityEstimator::new(500).estimate(
        &held,
        drawn,
        &remaining(drawn),
        true,
        &mut SeededRandom::new(13),
    );
    assert_eq!(estimate.bingo[&player(1)], 50.0);
    assert_eq!(estimate.bingo[&player(2)], 50.0);
    assert_eq!(estimate.bingo[&player(3)], 0.0);
}
