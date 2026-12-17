mod support;

use bingo_domain::{Figure, NumberSet, SessionError};
use support::*;

fn drawing_session(random: &mut SeededRandom) -> bingo_domain::Session {
    let mut session = new_session(1, random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 2, random).unwrap();
    session.start_drawing().unwrap();
    session
}

#[test]
fn drawing_a_ball_adds_an_undrawn_number() {
    let mut random = SeededRandom::new(1);
    let mut session = drawing_session(&mut random);
    for _ in 0..30 {
        session.draw(&mut random).unwrap();
    }
    let before = session.drum().drawn();

    let ball = session.draw(&mut random).unwrap().value;

    assert!(!before.contains(ball.number));
    assert_eq!(session.drum().history().len(), 31);
    assert_eq!(ball.position.value(), 31);
}

#[test]
fn ninety_draws_cover_every_number_once_and_then_the_drum_is_empty() {
    let mut random = SeededRandom::new(2);
    let mut session = drawing_session(&mut random);
    for _ in 0..90 {
        session.draw(&mut random).unwrap();
    }
    assert_eq!(session.drum().drawn(), NumberSet::full());
    assert_eq!(session.draw(&mut random), Err(SessionError::DrumEmpty));
}

#[test]
fn drawing_while_paused_is_rejected() {
    let mut random = SeededRandom::new(3);
    let mut session = drawing_session(&mut random);
    session.pause().unwrap();
    assert_eq!(session.draw(&mut random), Err(SessionError::GamePaused));
    session.resume().unwrap();
    assert!(session.draw(&mut random).is_ok());
}

#[test]
fn drawing_outside_the_drawing_phase_is_rejected() {
    let mut random = SeededRandom::new(4);
    let mut session = new_session(1, &mut random);
    assert_eq!(
        session.draw(&mut random),
        Err(SessionError::InvalidSessionState)
    );

    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    session.start_drawing().unwrap();
    win(&mut session, &mut random, Figure::Bingo);
    assert_eq!(
        session.draw(&mut random),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn same_seed_reproduces_the_whole_game() {
    let play = || {
        let mut random = SeededRandom::new(5);
        let mut session = drawing_session(&mut random);
        for _ in 0..90 {
            session.draw(&mut random).unwrap();
        }
        session.drum().history().to_vec()
    };
    assert_eq!(play(), play());
}

#[test]
fn history_keeps_the_draw_order() {
    let mut random = SeededRandom::new(6);
    let mut session = drawing_session(&mut random);
    let drawn: Vec<_> = (0..3)
        .map(|_| session.draw(&mut random).unwrap().value)
        .collect();
    for (index, ball) in drawn.iter().enumerate() {
        assert_eq!(usize::from(ball.position.value()), index + 1);
        assert_eq!(session.drum().history()[index], ball.number);
        assert!(session.drum().is_drawn(ball.number));
    }
}
