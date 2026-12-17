mod support;

use std::collections::BTreeSet;

use bingo_domain::{CardError, CardOrigin, CardState, Figure, MAX_CARDS_PER_PLAYER, SessionError};
use support::*;

#[test]
fn pool_size_matches_configuration() {
    let session = new_session(20, &mut SeededRandom::new(1));
    let available = session.available_cards();
    assert_eq!(available.len(), 120);
    let series: BTreeSet<_> = available
        .iter()
        .map(|card| match session.card_origin(*card).unwrap() {
            CardOrigin::Pool { series } => series,
            CardOrigin::Paper => panic!("pool card expected"),
        })
        .collect();
    assert_eq!(series.len(), 20);
}

#[test]
fn pool_cards_are_unique() {
    let session = new_session(30, &mut SeededRandom::new(2));
    let numbers: BTreeSet<_> = session
        .available_cards()
        .iter()
        .map(|card| session.card(*card).unwrap().layout())
        .collect();
    assert_eq!(numbers.len(), 180);
}

#[test]
fn host_adds_series_without_changing_existing_cards() {
    let mut random = SeededRandom::new(3);
    let mut session = new_session(20, &mut random);
    let before: Vec<_> = session
        .available_cards()
        .iter()
        .map(|card| (*card, session.card(*card).unwrap().clone()))
        .collect();

    let added = session.add_series(5, &mut random).unwrap().value;

    assert_eq!(added.len(), 30);
    assert_eq!(session.available_cards().len(), 150);
    for (card, numbers) in before {
        assert_eq!(session.card(card).unwrap(), &numbers);
    }
}

#[test]
fn reservation_during_a_game_is_rejected() {
    let mut random = SeededRandom::new(4);
    let mut session = new_session(2, &mut random);
    let player = join(&mut session, "Diego");
    let cards = session.available_cards();
    session.reserve(player, cards[0]).unwrap();
    session.start_drawing().unwrap();

    assert_eq!(
        session.reserve(player, cards[1]),
        Err(SessionError::SelectionClosed)
    );
    assert_eq!(
        session.release(player, cards[0]),
        Err(SessionError::SelectionClosed)
    );
}

#[test]
fn player_reserves_an_available_card() {
    let mut session = new_session(1, &mut SeededRandom::new(5));
    let player = join(&mut session, "Diego");
    let card = session.available_cards()[0];

    session.reserve(player, card).unwrap();

    assert_eq!(session.card_state(card).unwrap(), CardState::Held(player));
    assert!(!session.available_cards().contains(&card));
    assert_eq!(session.cards_of(player), vec![card]);
}

#[test]
fn card_reserved_by_another_player_is_unavailable() {
    let mut session = new_session(1, &mut SeededRandom::new(6));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();

    assert_eq!(
        session.reserve(alejandro, card),
        Err(SessionError::CardUnavailable(card))
    );
}

#[test]
fn quick_pick_reserves_random_available_cards() {
    let mut random = SeededRandom::new(7);
    let mut session = new_session(2, &mut random);
    let player = join(&mut session, "Diego");

    let picked = session.quick_pick(player, 3, &mut random).unwrap().value;

    assert_eq!(picked.len(), 3);
    assert_eq!(session.cards_of(player), picked);
    assert_eq!(session.available_cards().len(), 9);
}

#[test]
fn quick_pick_with_not_enough_cards_reserves_nothing() {
    let mut random = SeededRandom::new(8);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");

    let result = session.quick_pick(player, 7, &mut random);

    assert_eq!(
        result,
        Err(SessionError::NotEnoughAvailableCards {
            requested: 7,
            available: 6
        })
    );
    assert!(session.cards_of(player).is_empty());
}

#[test]
fn reservations_persist_between_games() {
    let mut random = SeededRandom::new(9);
    let mut session = new_session(2, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let diego_cards = session.quick_pick(diego, 2, &mut random).unwrap().value;
    let alejandro_cards = session.quick_pick(alejandro, 3, &mut random).unwrap().value;
    session.start_drawing().unwrap();
    win(&mut session, &mut random, Figure::Bingo);

    session.open_next_game().unwrap();

    assert_eq!(session.cards_of(diego), diego_cards);
    assert_eq!(session.cards_of(alejandro), alejandro_cards);
    for card in diego_cards.iter().chain(&alejandro_cards) {
        assert!(!session.available_cards().contains(card));
    }
}

#[test]
fn released_pool_card_can_be_taken_by_another_player() {
    let mut session = new_session(1, &mut SeededRandom::new(10));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();

    session.release(diego, card).unwrap();
    session.reserve(alejandro, card).unwrap();

    assert_eq!(
        session.card_state(card).unwrap(),
        CardState::Held(alejandro)
    );
}

#[test]
fn releasing_a_card_held_by_another_player_is_rejected() {
    let mut session = new_session(1, &mut SeededRandom::new(11));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();

    assert_eq!(
        session.release(alejandro, card),
        Err(SessionError::CardNotOwned(card))
    );
}

#[test]
fn exceeding_the_card_limit_is_rejected() {
    let mut random = SeededRandom::new(12);
    let mut session = new_session(5, &mut random);
    let player = join(&mut session, "Diego");
    session
        .quick_pick(player, MAX_CARDS_PER_PLAYER, &mut random)
        .unwrap();
    let extra = session.available_cards()[0];

    assert_eq!(
        session.reserve(player, extra),
        Err(SessionError::CardLimitExceeded)
    );
    let physical = session.card(extra).unwrap().layout();
    assert_eq!(
        session.register_physical(player, physical),
        Err(SessionError::CardLimitExceeded)
    );
}

#[test]
fn players_without_cards_do_not_take_part() {
    let mut session = new_session(1, &mut SeededRandom::new(13));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();

    session.start_drawing().unwrap();

    assert!(
        session
            .game_cards()
            .all(|played| played.holder != alejandro)
    );
    assert_eq!(session.game_cards().count(), 1);
}

#[test]
fn valid_physical_card_is_registered() {
    let mut random = SeededRandom::new(14);
    let donor = new_session(1, &mut SeededRandom::new(99));
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");

    let card = session.register_physical(player, layout).unwrap().value;

    assert_eq!(session.card_origin(card).unwrap(), CardOrigin::Paper);
    assert_eq!(session.card_state(card).unwrap(), CardState::Held(player));
    assert!(session.is_on_paper(card).unwrap());
}

#[test]
fn invalid_physical_card_is_rejected() {
    let mut session = new_session(1, &mut SeededRandom::new(15));
    let player = join(&mut session, "Diego");
    let mut layout = session.card(session.available_cards()[0]).unwrap().layout();
    layout[0] = [None; 9];

    assert!(matches!(
        session.register_physical(player, layout),
        Err(SessionError::InvalidCard(CardError::InvalidRow {
            row: 1,
            ..
        }))
    ));
}

#[test]
fn physical_card_held_by_another_player_is_rejected() {
    let mut session = new_session(1, &mut SeededRandom::new(16));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();
    let layout = session.card(card).unwrap().layout();

    assert_eq!(
        session.register_physical(alejandro, layout),
        Err(SessionError::CardHeld)
    );
}

#[test]
fn physical_card_matching_an_available_pool_card_reuses_it() {
    let mut session = new_session(1, &mut SeededRandom::new(17));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let pool_card = session.available_cards()[0];
    let layout = session.card(pool_card).unwrap().layout();

    let physical = session.register_physical(diego, layout).unwrap().value;

    assert_eq!(physical, pool_card);
    assert_eq!(
        session.card_state(pool_card).unwrap(),
        CardState::Held(diego)
    );
    assert!(session.is_on_paper(pool_card).unwrap());
    assert!(matches!(
        session.card_origin(pool_card).unwrap(),
        CardOrigin::Pool { .. }
    ));
    assert!(!session.available_cards().contains(&pool_card));
    assert_eq!(
        session.reserve(alejandro, pool_card),
        Err(SessionError::CardUnavailable(pool_card))
    );
}

#[test]
fn available_cards_never_include_physical_cards() {
    let mut session = new_session(1, &mut SeededRandom::new(18));
    let donor = new_session(1, &mut SeededRandom::new(98));
    let player = join(&mut session, "Diego");
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let physical = session.register_physical(player, layout).unwrap().value;
    session.release(player, physical).unwrap();

    assert!(
        session
            .available_cards()
            .iter()
            .all(|card| !session.card_origin(*card).unwrap().is_paper())
    );
}

#[test]
fn released_physical_card_becomes_inactive() {
    let mut session = new_session(1, &mut SeededRandom::new(19));
    let donor = new_session(1, &mut SeededRandom::new(97));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let physical = session.register_physical(diego, layout).unwrap().value;

    session.release(diego, physical).unwrap();

    assert_eq!(session.card_state(physical).unwrap(), CardState::Inactive);
    assert!(session.cards_of(diego).is_empty());
    assert!(!session.available_cards().contains(&physical));
    assert_eq!(
        session.reserve(alejandro, physical),
        Err(SessionError::CardUnavailable(physical))
    );
}

#[test]
fn re_registering_an_inactive_physical_card_reactivates_it() {
    let mut session = new_session(1, &mut SeededRandom::new(20));
    let donor = new_session(1, &mut SeededRandom::new(96));
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let physical = session.register_physical(diego, layout).unwrap().value;
    session.release(diego, physical).unwrap();

    let again = session.register_physical(alejandro, layout).unwrap().value;

    assert_eq!(again, physical);
    assert_eq!(
        session.card_state(physical).unwrap(),
        CardState::Held(alejandro)
    );
}

#[test]
fn released_paper_held_pool_card_becomes_available() {
    let mut session = new_session(1, &mut SeededRandom::new(21));
    let diego = join(&mut session, "Diego");
    let pool_card = session.available_cards()[0];
    let layout = session.card(pool_card).unwrap().layout();
    session.register_physical(diego, layout).unwrap();

    session.release(diego, pool_card).unwrap();

    assert_eq!(session.card_state(pool_card).unwrap(), CardState::Available);
    assert!(session.available_cards().contains(&pool_card));
    assert!(!session.is_on_paper(pool_card).unwrap());
}
