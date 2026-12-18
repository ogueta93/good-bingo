mod support;

use bingo_domain::{CardId, Figure, PlayerId, Session, SessionError};
use support::*;

struct Table {
    session: Session,
    random: SeededRandom,
    diego: PlayerId,
    diego_card: CardId,
}

fn drawing_table(seed: u64) -> Table {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let diego_card = session.available_cards()[0];
    session.reserve(diego, diego_card).unwrap();
    session.start_drawing().unwrap();
    Table {
        session,
        random,
        diego,
        diego_card,
    }
}

fn is_drawn(session: &Session, numbers: bingo_domain::NumberSet) -> bool {
    numbers.is_subset_of(session.drum().drawn())
}

fn finish_with_diego_bingo(t: &mut Table, also_complete: Option<CardId>) {
    if t.session.is_figure_open(Figure::Line) {
        win(&mut t.session, &mut t.random, Figure::Line);
    }
    let diego_card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(diego_card).unwrap().bingo == 100
            && also_complete.is_none_or(|card| is_drawn(s, s.card(card).unwrap().numbers()))
    });
    mark_drawn_numbers(&mut t.session, diego_card);
    let claim = claim(&mut t.session, diego_card, Figure::Bingo);
    t.session.pause().unwrap();
    t.session.resolve(Figure::Bingo, &[claim]).unwrap();
}

fn bingo_payouts(session: &Session) -> Vec<(CardId, PlayerId, u64)> {
    session
        .settlement()
        .unwrap()
        .payouts
        .iter()
        .filter(|payout| payout.figure == Figure::Bingo)
        .map(|payout| (payout.card, payout.player, payout.amount.cents()))
        .collect()
}

#[test]
fn forgotten_paper_player_joins_a_paused_game() {
    let mut t = drawing_table(1);
    t.session.draw(&mut t.random).unwrap();
    t.session.pause().unwrap();
    let carmen = join(&mut t.session, "Carmen");

    let card = t
        .session
        .register_physical(carmen, paper_layout(&mut t.random))
        .unwrap()
        .value;

    assert_eq!(holder_of(&t.session, card), carmen);
    assert_eq!(t.session.prize_pool(), euros(200));
}

#[test]
fn forgotten_card_of_a_registered_player_joins_the_game() {
    let mut t = drawing_table(2);
    t.session.pause().unwrap();
    t.session
        .register_physical(t.diego, paper_layout(&mut t.random))
        .unwrap();
    let played = t
        .session
        .game_cards()
        .filter(|played| played.holder == t.diego)
        .count();
    assert_eq!(played, 2);
}

#[test]
fn registering_while_drawing_is_rejected() {
    let mut t = drawing_table(3);
    assert_eq!(
        t.session
            .register_physical(t.diego, paper_layout(&mut t.random)),
        Err(SessionError::GameNotPaused)
    );
}

#[test]
fn pool_cards_cannot_be_reserved_while_paused() {
    let mut t = drawing_table(4);
    t.session.pause().unwrap();
    let card = t.session.available_cards()[0];
    assert_eq!(
        t.session.reserve(t.diego, card),
        Err(SessionError::SelectionClosed)
    );
}

#[test]
fn late_card_is_checked_against_balls_drawn_before_it() {
    let mut t = drawing_table(5);
    let late = loop {
        t.session.draw(&mut t.random).unwrap();
        let drawn_row = t.session.available_cards().into_iter().find(|card| {
            let rows = t.session.card(*card).unwrap().rows();
            rows.iter().any(|row| is_drawn(&t.session, *row))
        });
        if let Some(card) = drawn_row {
            break card;
        }
    };
    t.session.pause().unwrap();
    let carmen = join(&mut t.session, "Carmen");
    let layout = t.session.card(late).unwrap().layout();

    let card = t.session.register_physical(carmen, layout).unwrap().value;
    let claim = t.session.claim_as_host(card, Figure::Line).unwrap().value;

    assert_eq!(card, late);
    assert_eq!(t.session.card_progress(card).unwrap().line, 100);
    assert!(claim.correct);
}

#[test]
fn forgotten_card_after_the_bingo_recalculates_the_settlement() {
    let mut t = drawing_table(6);
    finish_with_diego_bingo(&mut t, None);
    let carmen = join(&mut t.session, "Carmen");

    let card = t
        .session
        .register_physical(carmen, paper_layout(&mut t.random))
        .unwrap()
        .value;

    assert_eq!(t.session.prize_pool(), euros(200));
    let settlement = t.session.settlement().unwrap();
    assert_eq!(settlement.pool, euros(200));
    assert_eq!(
        bingo_payouts(&t.session),
        vec![(t.diego_card, t.diego, 140)]
    );
    let records = t.session.game_records();
    assert_eq!(records.len(), 1);
    assert_eq!(records[0].prize_pool, euros(200));
    assert!(records[0].cards.contains(&(card, carmen)));
}

#[test]
fn forgotten_player_becomes_the_real_bingo_winner() {
    let mut t = drawing_table(7);
    let forgotten = t.session.available_cards()[0];
    finish_with_diego_bingo(&mut t, Some(forgotten));
    let carmen = join(&mut t.session, "Carmen");
    let layout = t.session.card(forgotten).unwrap().layout();
    let card = t.session.register_physical(carmen, layout).unwrap().value;

    let settlement = t.session.correct_winners(&[], &[card]).unwrap().value;

    assert_eq!(settlement.pool, euros(200));
    assert_eq!(bingo_payouts(&t.session), vec![(card, carmen, 180)]);
    let records = t.session.game_records();
    assert_eq!(records.len(), 1);
    assert!(records[0].cards.contains(&(card, carmen)));
    assert_eq!(records[0].payouts, settlement.payouts);
    assert_eq!(t.session.player_stats_of(t.diego).bingos_won, 0);
    assert_eq!(t.session.player_stats_of(t.diego).total_won, euros(0));
    assert_eq!(t.session.player_stats_of(carmen).bingos_won, 1);
    assert_eq!(t.session.player_stats_of(carmen).total_won, euros(180));
}

#[test]
fn winner_with_an_incomplete_figure_is_rejected() {
    let mut random = SeededRandom::new(8);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(alejandro, cards[1]).unwrap();
    session.start_drawing().unwrap();
    let winner = win(&mut session, &mut random, Figure::Bingo);
    let loser = if winner == cards[0] {
        cards[1]
    } else {
        cards[0]
    };
    assert!(!is_drawn(&session, session.card(loser).unwrap().numbers()));
    let settlement = session.settlement().cloned();
    let records = session.game_records().to_vec();

    assert_eq!(
        session.correct_winners(&[], &[loser]),
        Err(SessionError::InvalidWinner(loser))
    );
    assert_eq!(session.settlement().cloned(), settlement);
    assert_eq!(session.game_records(), records.as_slice());
}

#[test]
fn bingo_winners_are_required() {
    let mut t = drawing_table(9);
    finish_with_diego_bingo(&mut t, None);
    assert_eq!(
        t.session.correct_winners(&[t.diego_card], &[]),
        Err(SessionError::NoWinnersSelected)
    );
}

#[test]
fn removing_the_line_winner_adds_the_line_prize_to_the_bingo() {
    let mut t = drawing_table(10);
    win(&mut t.session, &mut t.random, Figure::Line);
    finish_with_diego_bingo(&mut t, None);

    let settlement = t
        .session
        .correct_winners(&[], &[t.diego_card])
        .unwrap()
        .value;

    assert_eq!(settlement.payouts.len(), 1);
    assert_eq!(bingo_payouts(&t.session), vec![(t.diego_card, t.diego, 90)]);
    assert_eq!(settlement.host_share, euros(10));
}

#[test]
fn the_previous_game_cannot_be_corrected_after_opening_the_next() {
    let mut t = drawing_table(11);
    finish_with_diego_bingo(&mut t, None);
    t.session.open_next_game().unwrap();
    assert_eq!(
        t.session.correct_winners(&[], &[t.diego_card]),
        Err(SessionError::InvalidSessionState)
    );
}

#[test]
fn resting_players_do_not_pay() {
    let mut random = SeededRandom::new(12);
    let mut session = new_session(2, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 7, &mut random).unwrap();
    session.quick_pick(alejandro, 3, &mut random).unwrap();
    session.set_resting(alejandro, true).unwrap();

    let pool = session.start_drawing().unwrap().value;

    assert_eq!(pool, euros(700));
}

#[test]
fn starting_with_only_resting_players_is_rejected() {
    let mut random = SeededRandom::new(13);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 2, &mut random).unwrap();
    session.set_resting(diego, true).unwrap();
    assert_eq!(session.start_drawing(), Err(SessionError::NoCardsSold));
}

#[test]
fn late_card_pays_the_line_with_the_final_pool() {
    let mut random = SeededRandom::new(14);
    let mut session = new_session(4, &mut random);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 20, &mut random).unwrap();
    assert_eq!(session.start_drawing().unwrap().value, euros(2000));
    win(&mut session, &mut random, Figure::Line);
    session.pause().unwrap();

    session
        .register_physical(diego, paper_layout(&mut random))
        .unwrap();
    assert_eq!(session.prize_pool(), euros(2100));
    session.resume().unwrap();
    win(&mut session, &mut random, Figure::Bingo);

    let line: Vec<u64> = session
        .settlement()
        .unwrap()
        .payouts
        .iter()
        .filter(|payout| payout.figure == Figure::Line)
        .map(|payout| payout.amount.cents())
        .collect();
    assert_eq!(line, vec![420]);
}

#[test]
fn resting_games_do_not_count_in_player_statistics() {
    let mut random = SeededRandom::new(15);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 1, &mut random).unwrap();
    session.quick_pick(alejandro, 1, &mut random).unwrap();
    for _ in 0..2 {
        session.start_drawing().unwrap();
        win(&mut session, &mut random, Figure::Bingo);
        session.open_next_game().unwrap();
    }
    session.set_resting(diego, true).unwrap();
    session.start_drawing().unwrap();
    win(&mut session, &mut random, Figure::Bingo);

    let stats = session.player_stats_of(diego);
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.total_spent, euros(200));
    assert_eq!(session.player_stats_of(alejandro).games_played, 3);
}
