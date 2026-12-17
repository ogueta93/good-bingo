use proptest::prelude::*;

use super::*;
use crate::number_set::NumberSet;
use crate::test_support::SeededRandom;

fn assert_valid_series(series: &Series) {
    let cards = series.cards();
    let total: usize = cards.iter().map(|card| card.numbers().len()).sum();
    let union = cards
        .iter()
        .fold(NumberSet::EMPTY, |all, card| all.union(card.numbers()));
    assert_eq!(total, 90);
    assert_eq!(union, NumberSet::full());
    for card in cards {
        assert_eq!(Card::new(card.layout()).as_ref(), Ok(card));
    }
}

#[test]
fn series_covers_all_numbers_once() {
    let series = Series::generate(&mut SeededRandom::new(7)).unwrap();
    assert_valid_series(&series);
}

#[test]
fn same_seed_generates_the_same_series() {
    let first = Series::generate(&mut SeededRandom::new(42)).unwrap();
    let second = Series::generate(&mut SeededRandom::new(42)).unwrap();
    assert_eq!(first, second);
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(2_000))]

    #[test]
    fn generated_series_are_always_valid(seed in any::<u64>()) {
        let series = Series::generate(&mut SeededRandom::new(seed)).unwrap();
        assert_valid_series(&series);
    }
}
