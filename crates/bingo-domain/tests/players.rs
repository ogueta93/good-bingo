mod support;

use bingo_domain::{CardState, GamePhase, PlayerStatus, SessionError};
use support::*;

fn selection_session(seed: u64) -> (bingo_domain::Session, SeededRandom) {
    let mut random = SeededRandom::new(seed);
    let session = new_session(3, &mut random);
    (session, random)
}

#[test]
fn the_host_adds_a_player_by_name() {
    let (mut session, _) = selection_session(1);
    let carmen = join(&mut session, "  Carmen ");
    let player = session.player(carmen).unwrap();
    assert_eq!(player.name.as_str(), "Carmen");
    assert_eq!(player.status, PlayerStatus::Active);
    assert!(session.players().any(|p| p.id == carmen));
}

#[test]
fn players_cannot_be_added_to_a_closed_session() {
    let (mut session, _) = selection_session(2);
    session.close().unwrap();
    assert_eq!(session.join("Carmen"), Err(SessionError::SessionClosed));
}

#[test]
fn names_are_unique_regardless_of_case() {
    let (mut session, _) = selection_session(3);
    join(&mut session, "Diego");
    assert_eq!(session.join(" diego "), Err(SessionError::NameTaken));
}

#[test]
fn names_must_have_between_1_and_20_characters() {
    let (mut session, _) = selection_session(4);
    assert_eq!(session.join("   "), Err(SessionError::InvalidName));
    assert_eq!(
        session.join(&"a".repeat(21)),
        Err(SessionError::InvalidName)
    );
    assert!(session.join(&"ñ".repeat(20)).is_ok());
}

#[test]
fn the_name_of_a_player_who_left_can_be_reused() {
    let (mut session, _) = selection_session(5);
    let first = join(&mut session, "Diego");
    session.leave(first).unwrap();
    let second = join(&mut session, "Diego");
    assert_ne!(first, second);
}

#[test]
fn renaming_changes_the_name_everywhere() {
    let (mut session, _) = selection_session(6);
    let diego = join(&mut session, "Diego");
    session.rename(diego, "Diego G.").unwrap();
    assert_eq!(session.player(diego).unwrap().name.as_str(), "Diego G.");
    session.rename(diego, "DIEGO G.").unwrap();
    assert_eq!(session.player(diego).unwrap().name.as_str(), "DIEGO G.");
}

#[test]
fn renaming_to_a_taken_name_is_rejected() {
    let (mut session, _) = selection_session(7);
    let diego = join(&mut session, "Diego");
    join(&mut session, "Alejandro");
    assert_eq!(
        session.rename(diego, "alejandro"),
        Err(SessionError::NameTaken)
    );
}

#[test]
fn a_resting_player_keeps_cards_but_does_not_play() {
    let (mut session, mut random) = selection_session(8);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let cards = session.quick_pick(diego, 3, &mut random).unwrap().value;
    session.quick_pick(alejandro, 1, &mut random).unwrap();
    session.set_resting(diego, true).unwrap();

    session.start_drawing().unwrap();

    assert!(session.game_cards().all(|played| played.holder != diego));
    assert_eq!(session.cards_of(diego), cards);
    assert!(session.player(diego).unwrap().is_resting());
}

#[test]
fn a_player_who_stops_resting_plays_again() {
    let (mut session, mut random) = selection_session(9);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 2, &mut random).unwrap();
    session.set_resting(diego, true).unwrap();
    session.set_resting(diego, false).unwrap();
    session.start_drawing().unwrap();
    assert_eq!(session.game_cards().count(), 2);
}

#[test]
fn resting_cannot_change_during_a_game() {
    let (mut session, mut random) = selection_session(10);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    session.start_drawing().unwrap();
    assert_eq!(
        session.set_resting(diego, true),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn the_host_releases_the_cards_of_a_resting_player() {
    let (mut session, mut random) = selection_session(11);
    let diego = join(&mut session, "Diego");
    let cards = session.quick_pick(diego, 4, &mut random).unwrap().value;
    session.set_resting(diego, true).unwrap();

    let released = session.release_resting_cards(diego).unwrap().value;

    assert_eq!(released, cards);
    assert!(session.cards_of(diego).is_empty());
    assert!(
        cards
            .iter()
            .all(|card| session.available_cards().contains(card))
    );
    assert!(session.player(diego).unwrap().is_resting());
}

#[test]
fn only_resting_players_have_their_cards_released_by_the_host() {
    let (mut session, mut random) = selection_session(12);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    assert_eq!(
        session.release_resting_cards(diego),
        Err(SessionError::PlayerNotResting(diego))
    );
}

#[test]
fn a_player_leaving_releases_cards_and_disappears() {
    let (mut session, mut random) = selection_session(13);
    let diego = join(&mut session, "Diego");
    let cards = session.quick_pick(diego, 2, &mut random).unwrap().value;
    let paper = session
        .register_physical(diego, paper_layout(&mut random))
        .unwrap()
        .value;

    session.leave(diego).unwrap();

    assert!(session.players().all(|player| player.id != diego));
    assert_eq!(session.player(diego).unwrap().status, PlayerStatus::Left);
    assert!(
        cards
            .iter()
            .all(|card| session.available_cards().contains(card))
    );
    assert_eq!(session.card_state(paper).unwrap(), CardState::Inactive);
}

#[test]
fn a_player_who_left_keeps_statistics() {
    let (mut session, mut random) = selection_session(14);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 3, &mut random).unwrap();
    session.start_drawing().unwrap();
    win(&mut session, &mut random, bingo_domain::Figure::Bingo);
    assert_eq!(session.game_phase(), GamePhase::Finished);

    session.leave(diego).unwrap();

    let stats = session.player_stats_of(diego);
    assert_eq!(stats.games_played, 1);
    assert_eq!(stats.bingos_won, 1);
    assert_eq!(session.player(diego).unwrap().status, PlayerStatus::Left);
}

#[test]
fn players_cannot_leave_during_a_game() {
    let (mut session, mut random) = selection_session(15);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    session.start_drawing().unwrap();
    assert_eq!(session.leave(diego), Err(SessionError::InvalidSessionState));
}

#[test]
fn players_who_left_cannot_be_acted_on() {
    let (mut session, mut random) = selection_session(16);
    let diego = join(&mut session, "Diego");
    session.leave(diego).unwrap();
    assert_eq!(
        session.register_physical(diego, paper_layout(&mut random)),
        Err(SessionError::UnknownPlayer(diego))
    );
    assert_eq!(
        session.rename(diego, "Ghost"),
        Err(SessionError::UnknownPlayer(diego))
    );
}
