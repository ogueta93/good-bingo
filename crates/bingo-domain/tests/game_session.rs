mod support;

use bingo_domain::{Figure, GamePhase, Session, SessionConfig, SessionError, SessionEvent};
use support::*;

#[test]
fn valid_configuration_creates_a_session_with_its_pool() {
    let mut random = SeededRandom::new(1);
    let outcome = Session::create(config(100), 20, &mut random).unwrap();
    let session = outcome.value;
    assert_eq!(session.available_cards().len(), 120);
    assert_eq!(session.game_phase(), GamePhase::CardSelection);
    assert_eq!(session.game_number().value(), 1);
    assert!(outcome.events.contains(&SessionEvent::SessionCreated));
}

#[test]
fn invalid_configurations_are_rejected() {
    assert_eq!(
        SessionConfig::new(euros(100), 40, 70),
        Err(SessionError::InvalidDistribution)
    );
    assert_eq!(
        SessionConfig::new(euros(0), 20, 70),
        Err(SessionError::InvalidPrice)
    );
    assert!(matches!(
        Session::create(config(100), 0, &mut SeededRandom::new(2)),
        Err(SessionError::InvalidSeriesCount)
    ));
}

#[test]
fn the_pool_holds_at_most_a_hundred_series() {
    let mut random = SeededRandom::new(2);
    assert!(matches!(
        Session::create(config(100), u32::MAX, &mut random),
        Err(SessionError::InvalidSeriesCount)
    ));

    let mut session = new_session(96, &mut random);
    let cards = session.available_cards().len();
    assert_eq!(
        session.add_series(5, &mut random),
        Err(SessionError::InvalidSeriesCount)
    );
    assert_eq!(session.available_cards().len(), cards);
    session.add_series(4, &mut random).unwrap();
    assert_eq!(session.available_cards().len(), 600);
}

#[test]
fn configuration_change_applies_to_the_upcoming_game_only() {
    let mut random = SeededRandom::new(3);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);
    session.open_next_game().unwrap();

    session.change_configuration(config(250)).unwrap();
    start_drawing(&mut session);

    assert_eq!(session.prize_pool(), euros(250));
    assert_eq!(session.game_records()[0].card_price, euros(100));
}

#[test]
fn configuration_change_during_a_game_is_rejected() {
    let mut random = SeededRandom::new(4);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    start_drawing(&mut session);
    assert_eq!(
        session.change_configuration(config(250)),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn players_get_unique_identities() {
    let mut session = new_session(1, &mut SeededRandom::new(5));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    assert_ne!(diego, alejandro);
    assert_eq!(session.players().count(), 2);
}

#[test]
fn player_joining_during_a_game_plays_from_the_next_one() {
    let mut random = SeededRandom::new(6);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    start_drawing(&mut session);

    let late = join(&mut session, "Late");
    assert!(session.game_cards().all(|played| played.holder != late));
    assert_eq!(
        session.quick_pick(late, 1, &mut random),
        Err(SessionError::SelectionClosed)
    );

    win(&mut session, &mut random, Figure::Bingo);
    session.open_next_game().unwrap();
    session.quick_pick(late, 1, &mut random).unwrap();
    start_drawing(&mut session);
    assert!(session.game_cards().any(|played| played.holder == late));
}

#[test]
fn starting_without_cards_is_rejected_as_nobody_paid() {
    let mut session = new_session(1, &mut SeededRandom::new(7));
    join(&mut session, "Diego");
    assert_eq!(session.start_drawing(), Err(SessionError::NoPlayersPaid));
}

#[test]
fn game_moves_through_its_lifecycle() {
    let mut random = SeededRandom::new(8);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 2, &mut random).unwrap();
    assert_eq!(session.game_phase(), GamePhase::CardSelection);

    start_drawing(&mut session);
    assert_eq!(session.game_phase(), GamePhase::Drawing);
    session.pause().unwrap();
    assert_eq!(session.game_phase(), GamePhase::Paused);
    session.resume().unwrap();

    win(&mut session, &mut random, Figure::Bingo);
    assert_eq!(session.game_phase(), GamePhase::Finished);
    assert_eq!(
        session.start_drawing(),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn next_game_starts_clean_and_keeps_cards() {
    let mut random = SeededRandom::new(9);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    let cards = session.quick_pick(player, 2, &mut random).unwrap().value;
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Line);
    win(&mut session, &mut random, Figure::Bingo);

    let next = session.open_next_game().unwrap().value;

    assert_eq!(next.value(), 2);
    assert_eq!(session.game_phase(), GamePhase::CardSelection);
    assert!(session.drum().history().is_empty());
    assert_eq!(session.drum().remaining().len(), 90);
    assert!(session.claims().is_empty());
    assert!(session.marks_of(cards[0]).is_empty());
    assert!(session.is_figure_open(Figure::Line));
    assert!(session.is_figure_open(Figure::Bingo));
    assert_eq!(session.cards_of(player), cards);
}

#[test]
fn opening_the_next_game_too_early_is_rejected() {
    let mut random = SeededRandom::new(10);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    assert_eq!(
        session.open_next_game(),
        Err(SessionError::InvalidSessionState)
    );
    start_drawing(&mut session);
    assert_eq!(
        session.open_next_game(),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn bingo_can_be_resolved_after_the_drum_is_empty() {
    let mut random = SeededRandom::new(11);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    let card = session.quick_pick(player, 1, &mut random).unwrap().value[0];
    start_drawing(&mut session);
    for _ in 0..90 {
        session.draw(&mut random).unwrap();
    }
    mark_drawn_numbers(&mut session, card);
    let line = session.claim(player, card, Figure::Line).unwrap().value;
    session.pause().unwrap();
    session.resolve(Figure::Line, &[line.id]).unwrap();
    session.resume().unwrap();
    let claim = session.claim(player, card, Figure::Bingo).unwrap().value;

    session.pause().unwrap();
    session.resolve(Figure::Bingo, &[claim.id]).unwrap();

    assert_eq!(session.game_phase(), GamePhase::Finished);
}

#[test]
fn closing_after_a_finished_game_keeps_statistics() {
    let mut random = SeededRandom::new(12);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);

    session.close().unwrap();

    assert!(session.is_closed());
    assert_eq!(session.totals().games_played, 1);
    assert_eq!(session.join("Another"), Err(SessionError::SessionClosed));
    assert_eq!(session.open_next_game(), Err(SessionError::SessionClosed));
}

#[test]
fn closing_during_a_game_is_rejected() {
    let mut random = SeededRandom::new(13);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 1, &mut random).unwrap();
    start_drawing(&mut session);
    assert_eq!(session.close(), Err(SessionError::InvalidSessionState));
    assert_eq!(
        session.close_with_gala(&mut random),
        Err(SessionError::InvalidSessionState)
    );
    assert!(!session.is_closed());
}
