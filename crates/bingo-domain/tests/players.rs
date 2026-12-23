mod support;

use bingo_domain::{CardState, CardStyle, Figure, GamePhase, PlayerStatus, SessionError};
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
    session.close(&mut SeededRandom::new(1)).unwrap();
    assert_eq!(session.join("Carmen"), Err(SessionError::SessionClosed));
}

#[test]
fn names_are_unique_regardless_of_case() {
    let (mut session, _) = selection_session(3);
    join(&mut session, "Diego");
    assert_eq!(session.join(" diego "), Err(SessionError::NameTaken));
}

#[test]
fn names_must_have_between_1_and_14_characters() {
    let (mut session, _) = selection_session(4);
    assert_eq!(session.join("   "), Err(SessionError::InvalidName));
    assert_eq!(
        session.join("Maximiliano Gil"),
        Err(SessionError::InvalidName)
    );
    assert!(session.join(&"ñ".repeat(14)).is_ok());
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

    start_drawing(&mut session);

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
    start_drawing(&mut session);
    assert_eq!(session.game_cards().count(), 2);
}

#[test]
fn resting_cannot_change_during_a_game() {
    let (mut session, mut random) = selection_session(10);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    start_drawing(&mut session);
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
    start_drawing(&mut session);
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
    start_drawing(&mut session);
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

#[test]
fn new_players_use_the_neon_sign_style() {
    let (mut session, _) = selection_session(17);
    let diego = join(&mut session, "Diego");
    assert_eq!(
        session.player(diego).unwrap().card_style,
        CardStyle::NeonSign
    );
}

#[test]
fn card_style_changes_only_between_games() {
    let (mut session, mut random) = selection_session(18);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 2, &mut random).unwrap();
    let cards = session.cards_of(diego);
    session
        .set_card_style(diego, CardStyle::SlotMachine)
        .unwrap();
    assert_eq!(
        session.player(diego).unwrap().card_style,
        CardStyle::SlotMachine
    );
    assert_eq!(session.cards_of(diego), cards);

    start_drawing(&mut session);
    assert_eq!(
        session.set_card_style(diego, CardStyle::Arcade),
        Err(SessionError::InvalidSessionState)
    );
    session.pause().unwrap();
    assert_eq!(
        session.set_card_style(diego, CardStyle::Arcade),
        Err(SessionError::InvalidSessionState)
    );
    session.resume().unwrap();
    win(&mut session, &mut random, Figure::Bingo);
    session.set_card_style(diego, CardStyle::Arcade).unwrap();
    session.close(&mut random).unwrap();
    assert_eq!(
        session.set_card_style(diego, CardStyle::Marquee),
        Err(SessionError::SessionClosed)
    );
}

#[test]
fn renaming_during_a_game_is_rejected() {
    let (mut session, mut random) = selection_session(19);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 1, &mut random).unwrap();
    start_drawing(&mut session);
    assert_eq!(
        session.rename(diego, "Diego G."),
        Err(SessionError::InvalidSessionState)
    );
    assert_eq!(session.player(diego).unwrap().name.as_str(), "Diego");
}

#[test]
fn drawing_does_not_start_until_someone_paid() {
    let (mut session, mut random) = selection_session(20);
    let ana = join(&mut session, "Ana");
    session.quick_pick(ana, 2, &mut random).unwrap();
    assert_eq!(session.start_drawing(), Err(SessionError::NoPlayersPaid));
    assert_eq!(session.game_phase(), GamePhase::CardSelection);
}

#[test]
fn players_without_cards_or_resting_cannot_pay() {
    let (mut session, mut random) = selection_session(21);
    let ana = join(&mut session, "Ana");
    assert_eq!(
        session.set_paid(ana, true),
        Err(SessionError::NothingToPay(ana))
    );
    session.quick_pick(ana, 1, &mut random).unwrap();
    session.set_resting(ana, true).unwrap();
    assert_eq!(
        session.set_paid(ana, true),
        Err(SessionError::PlayerResting(ana))
    );
    assert!(!session.has_paid(ana));
}

#[test]
fn a_paid_player_cannot_change_cards_until_the_payment_is_undone() {
    let (mut session, mut random) = selection_session(22);
    let ana = join(&mut session, "Ana");
    session.quick_pick(ana, 1, &mut random).unwrap();
    let held = session.cards_of(ana)[0];
    session.set_paid(ana, true).unwrap();
    let free = session.available_cards()[0];

    assert_eq!(
        session.reserve(ana, free),
        Err(SessionError::PlayerPaid(ana))
    );
    assert_eq!(
        session.quick_pick(ana, 1, &mut random),
        Err(SessionError::PlayerPaid(ana))
    );
    assert_eq!(
        session.release(ana, held),
        Err(SessionError::PlayerPaid(ana))
    );
    assert_eq!(
        session.register_physical(ana, paper_layout(&mut random)),
        Err(SessionError::PlayerPaid(ana))
    );
    assert_eq!(
        session.set_resting(ana, true),
        Err(SessionError::PlayerPaid(ana))
    );

    session.set_paid(ana, false).unwrap();
    session.reserve(ana, free).unwrap();
    assert_eq!(session.cards_of(ana).len(), 2);
}

#[test]
fn only_paid_players_cards_play_and_unpaid_keep_theirs() {
    let (mut session, mut random) = selection_session(23);
    let ana = join(&mut session, "Ana");
    let bea = join(&mut session, "Bea");
    session.quick_pick(ana, 7, &mut random).unwrap();
    session.quick_pick(bea, 3, &mut random).unwrap();
    let bea_cards = session.cards_of(bea);
    session.set_paid(ana, true).unwrap();

    let pool = session.start_drawing().unwrap().value;

    assert_eq!(pool, euros(700));
    assert!(session.game_cards().all(|played| played.holder == ana));
    assert_eq!(session.cards_of(bea), bea_cards);
}

#[test]
fn opening_the_next_game_clears_every_payment() {
    let (mut session, mut random) = selection_session(24);
    let ana = join(&mut session, "Ana");
    session.quick_pick(ana, 1, &mut random).unwrap();
    start_drawing(&mut session);
    assert!(session.has_paid(ana));
    assert_eq!(
        session.set_paid(ana, false),
        Err(SessionError::SelectionClosed)
    );
    win(&mut session, &mut random, Figure::Bingo);
    session.open_next_game().unwrap();
    assert!(!session.has_paid(ana));
}
