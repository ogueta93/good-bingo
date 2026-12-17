use super::*;
use crate::test_support::SeededRandom;

fn drum_with(draws: usize, seed: u64) -> Drum {
    let mut drum = Drum::default();
    let mut random = SeededRandom::new(seed);
    for _ in 0..draws {
        drum.draw(&mut random).unwrap();
    }
    drum
}

#[test]
fn drawing_returns_an_undrawn_ball() {
    let mut drum = drum_with(30, 1);
    let before = drum.drawn();
    let ball = drum.draw(&mut SeededRandom::new(2)).unwrap();
    assert!(!before.contains(ball.number));
    assert_eq!(drum.history().len(), 31);
    assert_eq!(ball.position.value(), 31);
}

#[test]
fn drawing_all_balls_has_no_repetitions() {
    let drum = drum_with(90, 3);
    assert_eq!(drum.drawn(), NumberSet::full());
    assert!(drum.is_empty());
}

#[test]
fn empty_drum_rejects_draws() {
    let mut drum = drum_with(90, 4);
    assert_eq!(
        drum.draw(&mut SeededRandom::new(5)),
        Err(SessionError::DrumEmpty)
    );
}

#[test]
fn deterministic_source_reproduces_the_draw() {
    assert_eq!(drum_with(90, 9).history(), drum_with(90, 9).history());
}

#[test]
fn history_keeps_draw_positions() {
    let drum = drum_with(3, 11);
    let history = drum.history().to_vec();
    assert_eq!(history.len(), 3);
    for number in &history {
        assert!(drum.is_drawn(*number));
    }
    let undrawn = BallNumber::all()
        .find(|number| !history.contains(number))
        .unwrap();
    assert!(!drum.is_drawn(undrawn));
    assert_eq!(drum.position().value(), 3);
}
