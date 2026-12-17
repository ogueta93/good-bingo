mod support;

use bingo_domain::{CardId, Figure, PlayerId, Session};
use support::*;

fn play_single_card_game(session: &mut Session, random: &mut SeededRandom, with_line: bool) {
    session.start_drawing().unwrap();
    if with_line {
        win(session, random, Figure::Line);
    }
    win(session, random, Figure::Bingo);
}

fn session_with_one_card(seed: u64) -> (Session, SeededRandom, PlayerId, PlayerId, CardId) {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let card = session.available_cards()[0];
    session.reserve(diego, card).unwrap();
    (session, random, diego, alejandro, card)
}

#[test]
fn finished_games_are_recorded() {
    let (mut session, mut random, diego, _, card) = session_with_one_card(1);
    play_single_card_game(&mut session, &mut random, true);
    session.open_next_game().unwrap();
    play_single_card_game(&mut session, &mut random, false);

    let records = session.game_records();
    assert_eq!(records.len(), 2);
    let second = &records[1];
    assert_eq!(second.number.value(), 2);
    assert_eq!(second.prize_pool, euros(100));
    assert_eq!(second.cards, vec![(card, diego)]);
    assert!(!second.draw_history.is_empty());
    assert_eq!(second.payouts.len(), 1);
    assert_eq!(second.host_share, euros(10));
}

#[test]
fn card_statistics_span_different_holders() {
    let (mut session, mut random, diego, alejandro, card) = session_with_one_card(2);
    play_single_card_game(&mut session, &mut random, true);
    session.open_next_game().unwrap();
    session.release(diego, card).unwrap();
    session.reserve(alejandro, card).unwrap();
    play_single_card_game(&mut session, &mut random, false);
    session.open_next_game().unwrap();
    session.release(alejandro, card).unwrap();

    let stats = session.card_stats_of(card);
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.lines_won, 1);
    assert_eq!(stats.bingos_won, 2);
    assert_eq!(stats.total_won, euros(20 + 70 + 90));
    assert_eq!(session.player_stats_of(diego).total_won, euros(90));
    assert_eq!(session.player_stats_of(alejandro).total_won, euros(90));
}

#[test]
fn re_registered_physical_card_keeps_statistics() {
    let mut random = SeededRandom::new(3);
    let mut session = new_session(1, &mut random);
    let donor = new_session(1, &mut SeededRandom::new(33));
    let player = join(&mut session, "Paper");
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let card = session.register_physical(player, layout).unwrap().value;
    play_single_card_game(&mut session, &mut random, false);
    session.open_next_game().unwrap();
    session.release(player, card).unwrap();

    let again = session.register_physical(player, layout).unwrap().value;

    assert_eq!(again, card);
    assert_eq!(session.card_stats_of(card).bingos_won, 1);
}

#[test]
fn player_statistics_include_spending_and_balance() {
    let mut random = SeededRandom::new(4);
    let mut session = new_session(2, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 3, &mut random).unwrap();
    session.quick_pick(alejandro, 2, &mut random).unwrap();
    for game in 0..2 {
        if game > 0 {
            session.open_next_game().unwrap();
        }
        session.start_drawing().unwrap();
        win(&mut session, &mut random, Figure::Line);
        win(&mut session, &mut random, Figure::Bingo);
    }

    let stats = session.player_stats_of(diego);
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.cards_played, 6);
    assert_eq!(stats.total_spent, euros(600));
    assert_eq!(
        stats.net_balance().cents(),
        stats.total_won.cents() as i64 - 600
    );
}

#[test]
fn session_totals_and_rankings() {
    let mut random = SeededRandom::new(5);
    let mut session = new_session(2, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 3, &mut random).unwrap();
    session.quick_pick(alejandro, 3, &mut random).unwrap();
    for game in 0..3 {
        if game > 0 {
            session.open_next_game().unwrap();
        }
        session.start_drawing().unwrap();
        win(&mut session, &mut random, Figure::Bingo);
    }

    let totals = session.totals();
    assert_eq!(totals.games_played, 3);
    assert_eq!(totals.total_pools, euros(1_800));
    assert_eq!(
        totals.total_prizes + totals.total_host_share,
        totals.total_pools
    );

    let ranking = session.card_ranking_by_prizes();
    assert!(
        ranking
            .windows(2)
            .all(|pair| pair[0].prizes_won() >= pair[1].prizes_won())
    );
    let best = ranking[0];
    assert!(
        session
            .card_stats()
            .iter()
            .all(|stats| stats.prizes_won() <= best.prizes_won())
    );
    let by_amount = session.player_ranking_by_amount();
    assert!(
        by_amount
            .windows(2)
            .all(|pair| pair[0].total_won >= pair[1].total_won)
    );
}

#[test]
fn statistics_only_include_finished_games() {
    let (mut session, mut random, _, _, _) = session_with_one_card(6);
    for _ in 0..2 {
        play_single_card_game(&mut session, &mut random, false);
        session.open_next_game().unwrap();
    }
    session.start_drawing().unwrap();
    session.draw(&mut random).unwrap();

    assert_eq!(session.totals().games_played, 2);
}
