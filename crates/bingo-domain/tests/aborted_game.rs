mod support;

use bingo_domain::{Figure, GamePhase, PlayerId, Session, SessionError, SessionEvent};
use support::*;

struct Table {
    session: Session,
    random: SeededRandom,
    diego: PlayerId,
}

fn table() -> Table {
    let mut random = SeededRandom::new(7);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(diego, cards[1]).unwrap();
    Table {
        session,
        random,
        diego,
    }
}

fn drawing_table() -> Table {
    let mut t = table();
    start_drawing(&mut t.session);
    t.session.draw(&mut t.random).unwrap();
    t
}

#[test]
fn a_game_cannot_be_aborted_during_card_selection() {
    let mut t = table();

    assert_eq!(
        t.session.abort_game().err(),
        Some(SessionError::InvalidSessionState)
    );
}

#[test]
fn a_finished_game_cannot_be_aborted() {
    let mut t = drawing_table();
    win(&mut t.session, &mut t.random, Figure::Bingo);

    assert_eq!(
        t.session.abort_game().err(),
        Some(SessionError::InvalidSessionState)
    );
}

#[test]
fn aborting_restarts_the_same_game_from_card_selection() {
    let mut t = drawing_table();

    let outcome = t.session.abort_game().unwrap();

    assert_eq!(outcome.value.value(), 1);
    assert_eq!(
        outcome.events,
        vec![SessionEvent::GameAborted {
            game: outcome.value
        }]
    );
    assert_eq!(t.session.game_number().value(), 1);
    assert_eq!(t.session.game_phase(), GamePhase::CardSelection);
    assert!(t.session.drum().drawn().is_empty());
    assert!(t.session.claims().is_empty());
}

#[test]
fn a_paused_game_can_be_aborted() {
    let mut t = drawing_table();
    t.session.pause().unwrap();

    assert!(t.session.abort_game().is_ok());
    assert_eq!(t.session.game_phase(), GamePhase::CardSelection);
}

#[test]
fn aborting_keeps_cards_and_payments() {
    let mut t = drawing_table();

    t.session.abort_game().unwrap();

    assert_eq!(t.session.cards_of(t.diego).len(), 2);
    assert!(t.session.has_paid(t.diego));
}

#[test]
fn aborting_returns_the_extra_pot_to_pending() {
    let mut t = table();
    t.session.set_extra_pot(euros(150)).unwrap();
    start_drawing(&mut t.session);
    assert_eq!(t.session.extra_pot(), euros(0));

    t.session.abort_game().unwrap();

    assert_eq!(t.session.extra_pot(), euros(150));
}

#[test]
fn a_line_won_in_an_aborted_game_is_discarded() {
    let mut t = drawing_table();
    win(&mut t.session, &mut t.random, Figure::Line);

    t.session.abort_game().unwrap();

    assert!(t.session.is_figure_open(Figure::Line));
    assert!(t.session.settlement().is_none());
    assert!(t.session.game_records().is_empty());
}

#[test]
fn the_replayed_game_can_be_played_to_the_end() {
    let mut t = drawing_table();
    t.session.abort_game().unwrap();

    t.session.start_drawing().unwrap();
    win(&mut t.session, &mut t.random, Figure::Bingo);

    assert_eq!(t.session.game_records().len(), 1);
    assert_eq!(t.session.game_records()[0].number.value(), 1);
}
