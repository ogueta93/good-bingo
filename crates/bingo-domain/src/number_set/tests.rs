use super::*;

fn ball(value: u8) -> BallNumber {
    BallNumber::new(value).unwrap()
}

fn set(values: &[u8]) -> NumberSet {
    values.iter().map(|value| ball(*value)).collect()
}

#[test]
fn insert_contains_and_remove() {
    let mut numbers = NumberSet::EMPTY;
    numbers.insert(ball(90));
    assert!(numbers.contains(ball(90)));
    numbers.remove(ball(90));
    assert!(!numbers.contains(ball(90)));
    assert!(numbers.is_empty());
}

#[test]
fn full_set_has_90_numbers() {
    assert_eq!(NumberSet::full().len(), 90);
}

#[test]
fn set_operations() {
    let a = set(&[1, 2, 3]);
    let b = set(&[3, 4]);
    assert_eq!(a.intersection(b), set(&[3]));
    assert_eq!(a.union(b), set(&[1, 2, 3, 4]));
    assert_eq!(a.difference(b), set(&[1, 2]));
    assert!(set(&[1, 3]).is_subset_of(a));
    assert!(!b.is_subset_of(a));
}

#[test]
fn iterates_in_ascending_order() {
    let values: Vec<u8> = set(&[45, 7, 90]).iter().map(BallNumber::value).collect();
    assert_eq!(values, vec![7, 45, 90]);
}
