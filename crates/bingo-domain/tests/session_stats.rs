mod support;

use bingo_domain::{CardId, Figure, PlayerId, Session};
use support::*;

fn play_single_card_game(session: &mut Session, random: &mut SeededRandom) {
    start_drawing(session);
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
    play_single_card_game(&mut session, &mut random);
    session.open_next_game().unwrap();
    play_single_card_game(&mut session, &mut random);

    let records = session.game_records();
    assert_eq!(records.len(), 2);
    let second = &records[1];
    assert_eq!(second.number.value(), 2);
    assert_eq!(second.prize_pool, euros(100));
    assert_eq!(second.cards, vec![(card, diego)]);
    assert!(!second.draw_history.is_empty());
    assert_eq!(second.payouts.len(), 2);
    assert_eq!(second.host_share, euros(10));
}

#[test]
fn card_statistics_span_different_holders() {
    let (mut session, mut random, diego, alejandro, card) = session_with_one_card(2);
    play_single_card_game(&mut session, &mut random);
    session.open_next_game().unwrap();
    session.release(diego, card).unwrap();
    session.reserve(alejandro, card).unwrap();
    play_single_card_game(&mut session, &mut random);
    session.open_next_game().unwrap();
    session.release(alejandro, card).unwrap();

    let stats = session.card_stats_of(card);
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.lines_won, 2);
    assert_eq!(stats.bingos_won, 2);
    assert_eq!(stats.total_won, euros(20 + 70 + 20 + 70));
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
    play_single_card_game(&mut session, &mut random);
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
        start_drawing(&mut session);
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
        start_drawing(&mut session);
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
        play_single_card_game(&mut session, &mut random);
        session.open_next_game().unwrap();
    }
    start_drawing(&mut session);
    session.draw(&mut random).unwrap();

    assert_eq!(session.totals().games_played, 2);
}

fn balls_until_complete(session: &Session, card: CardId, figure: Figure) -> u32 {
    let card = session.card(card).unwrap();
    let mut drawn = bingo_domain::NumberSet::EMPTY;
    let history = session.game_records().last().unwrap().draw_history.clone();
    for (balls, ball) in (1..).zip(history) {
        drawn.insert(ball);
        let complete = match figure {
            Figure::Line => card.rows().iter().any(|row| row.is_subset_of(drawn)),
            Figure::Bingo => card.numbers().is_subset_of(drawn),
        };
        if complete {
            return balls;
        }
    }
    panic!("the card never completed the figure");
}

#[test]
fn records_count_the_balls_needed_for_each_figure() {
    let (mut session, mut random, _, _, card) = session_with_one_card(11);
    play_single_card_game(&mut session, &mut random);

    let record = session.game_records()[0].clone();
    let bingo_balls = balls_until_complete(&session, card, Figure::Bingo);
    assert_eq!(
        record.line_balls,
        Some(balls_until_complete(&session, card, Figure::Line))
    );
    assert_eq!(record.bingo_balls, Some(bingo_balls));
    assert_eq!(bingo_balls as usize, record.draw_history.len());
}

#[test]
fn a_late_claim_counts_the_ball_that_completed_the_card() {
    let (mut session, mut random, _, _, card) = session_with_one_card(12);
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Line);
    draw_until(&mut session, &mut random, |s| {
        s.card_progress(card).unwrap().bingo == 100
    });
    let completed_at = session.drum().history().len();
    session.draw(&mut random).unwrap();
    session.draw(&mut random).unwrap();
    mark_drawn_numbers(&mut session, card);
    let bingo = claim(&mut session, card, Figure::Bingo);
    session.pause().unwrap();
    session.resolve(Figure::Bingo, &[bingo]).unwrap();

    let record = &session.game_records()[0];
    assert_eq!(record.bingo_balls, Some(completed_at as u32));
    assert_eq!(record.draw_history.len(), completed_at + 2);
}

#[test]
fn corrected_winners_change_the_balls_needed() {
    let mut random = SeededRandom::new(13);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let carmen = join(&mut session, "Carmen");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(carmen, cards[1]).unwrap();
    start_drawing(&mut session);
    draw_until(&mut session, &mut random, |s| {
        cards[..2]
            .iter()
            .all(|card| s.card_progress(*card).unwrap().bingo == 100)
    });
    mark_drawn_numbers(&mut session, cards[0]);
    let line = claim(&mut session, cards[0], Figure::Line);
    session.resolve(Figure::Line, &[line]).unwrap();
    let bingo = claim(&mut session, cards[0], Figure::Bingo);
    session.resolve(Figure::Bingo, &[bingo]).unwrap();

    session.correct_winners(&[], &[cards[1]]).unwrap();

    let record = &session.game_records()[0];
    assert_eq!(record.line_balls, None);
    assert_eq!(
        record.bingo_balls,
        Some(balls_until_complete(&session, cards[1], Figure::Bingo))
    );
}

#[test]
fn session_statistics_follow_the_played_games() {
    let (mut session, mut random, diego, alejandro, _) = session_with_one_card(14);
    play_single_card_game(&mut session, &mut random);
    session.open_next_game().unwrap();
    play_single_card_game(&mut session, &mut random);

    let highlights = session.game_highlights();
    let records = session.game_records();
    let balls: Vec<u32> = records
        .iter()
        .map(|record| record.bingo_balls.unwrap())
        .collect();
    assert_eq!(
        highlights.fastest.unwrap().balls,
        *balls.iter().min().unwrap()
    );
    assert_eq!(
        highlights.slowest.unwrap().balls,
        *balls.iter().max().unwrap()
    );
    let draws: u32 = session.number_frequencies().iter().sum();
    assert_eq!(
        draws as usize,
        records
            .iter()
            .map(|record| record.draw_history.len())
            .sum::<usize>()
    );
    let everyone = session.player_stats();
    let position = |player| {
        let stats = session.player_stats_of(player);
        session.player_highlights(&stats, &everyone).position
    };
    assert_eq!(position(diego), 1);
    assert_eq!(position(alejandro), 2);
    assert_eq!(session.figure_leaders().bingo.unwrap().player, diego);
}
