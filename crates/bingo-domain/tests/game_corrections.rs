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
    start_drawing(&mut session);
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
fn registering_after_drawing_started_is_rejected() {
    let mut t = drawing_table(3);
    assert_eq!(
        t.session
            .register_physical(t.diego, paper_layout(&mut t.random)),
        Err(SessionError::SelectionClosed)
    );
    t.session.pause().unwrap();
    assert_eq!(
        t.session
            .register_physical(t.diego, paper_layout(&mut t.random)),
        Err(SessionError::SelectionClosed)
    );
    t.session.resume().unwrap();
    finish_with_diego_bingo(&mut t, None);
    assert_eq!(
        t.session
            .register_physical(t.diego, paper_layout(&mut t.random)),
        Err(SessionError::SelectionClosed)
    );
}

#[test]
fn missed_bingo_winner_becomes_the_real_winner() {
    let mut random = SeededRandom::new(7);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let carmen = join(&mut session, "Carmen");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    let carmen_card = session
        .register_physical(carmen, session.card(cards[1]).unwrap().layout())
        .unwrap()
        .value;
    start_drawing(&mut session);
    draw_until(&mut session, &mut random, |s| {
        [cards[0], carmen_card]
            .iter()
            .all(|card| s.card_progress(*card).unwrap().bingo == 100)
    });
    let line_claim = claim(&mut session, cards[0], Figure::Line);
    session.resolve(Figure::Line, &[line_claim]).unwrap();
    let bingo_claim = claim(&mut session, cards[0], Figure::Bingo);
    session.resolve(Figure::Bingo, &[bingo_claim]).unwrap();

    let settlement = session.correct_winners(&[], &[carmen_card]).unwrap().value;

    assert_eq!(settlement.pool, euros(200));
    assert_eq!(bingo_payouts(&session), vec![(carmen_card, carmen, 180)]);
    let records = session.game_records();
    assert_eq!(records.len(), 1);
    assert_eq!(records[0].payouts, settlement.payouts);
    assert_eq!(session.player_stats_of(carmen).bingos_won, 1);
    assert_eq!(session.player_stats_of(carmen).total_won, euros(180));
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
fn winner_with_an_incomplete_figure_is_rejected() {
    let mut random = SeededRandom::new(8);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(alejandro, cards[1]).unwrap();
    start_drawing(&mut session);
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

    let pool = start_drawing(&mut session);

    assert_eq!(pool, euros(700));
}

#[test]
fn starting_with_only_resting_players_is_rejected() {
    let mut random = SeededRandom::new(13);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    session.quick_pick(diego, 2, &mut random).unwrap();
    session.set_resting(diego, true).unwrap();
    assert_eq!(session.start_drawing(), Err(SessionError::NoPlayersPaid));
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
        start_drawing(&mut session);
        win(&mut session, &mut random, Figure::Bingo);
        session.open_next_game().unwrap();
    }
    session.set_resting(diego, true).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);

    let stats = session.player_stats_of(diego);
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.total_spent, euros(200));
    assert_eq!(session.player_stats_of(alejandro).games_played, 3);
}
