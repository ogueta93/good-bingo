mod support;

use std::collections::BTreeSet;

use bingo_domain::{
    AwardKind, BallNumber, CardId, Conduct, Figure, LATE_CLAIM_BALLS, PlayerId, Session,
    SessionError,
};
use support::*;

struct Table {
    session: Session,
    random: SeededRandom,
    diego: PlayerId,
    diego_card: CardId,
}

fn table(seed: u64) -> Table {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let carmen = join(&mut session, "Carmen");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(carmen, cards[1]).unwrap();
    Table {
        session,
        random,
        diego,
        diego_card: cards[0],
    }
}

fn drawing_table(seed: u64) -> Table {
    let mut t = table(seed);
    start_drawing(&mut t.session);
    t.session.draw(&mut t.random).unwrap();
    t
}

fn finish(t: &mut Table) {
    win(&mut t.session, &mut t.random, Figure::Bingo);
}

fn last_conduct(session: &Session, player: PlayerId) -> Conduct {
    session
        .game_records()
        .last()
        .unwrap()
        .conduct
        .get(&player)
        .copied()
        .unwrap_or_default()
}

fn undrawn_numbers(session: &Session, card: CardId, count: usize) -> Vec<BallNumber> {
    session
        .card(card)
        .unwrap()
        .numbers()
        .difference(session.drum().drawn())
        .iter()
        .take(count)
        .collect()
}

fn wrong_line_claim(t: &mut Table) {
    for number in undrawn_numbers(&t.session, t.diego_card, 2) {
        t.session.mark(t.diego, t.diego_card, number).unwrap();
    }
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    assert!(!claim.correct);
    t.session.reject_claim(claim.id).unwrap();
}

fn conduct_after_a_line_claimed_late_by(extra_balls: u32) -> Conduct {
    let mut t = table(40 + u64::from(extra_balls));
    start_drawing(&mut t.session);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    for _ in 0..extra_balls {
        t.session.draw(&mut t.random).unwrap();
    }
    mark_drawn_numbers(&mut t.session, card);
    let claim = t.session.claim(t.diego, card, Figure::Line).unwrap().value;
    t.session.pause().unwrap();
    t.session.resolve(Figure::Line, &[claim.id]).unwrap();
    t.session.resume().unwrap();
    finish(&mut t);
    last_conduct(&t.session, t.diego)
}

#[test]
fn a_claim_three_balls_after_the_figure_was_complete_is_late() {
    assert_eq!(
        conduct_after_a_line_claimed_late_by(LATE_CLAIM_BALLS).late_claims,
        1
    );
}

#[test]
fn a_prompt_claim_is_not_late() {
    let conduct = conduct_after_a_line_claimed_late_by(LATE_CLAIM_BALLS - 1);
    assert_eq!(conduct, Conduct::default());
}

#[test]
fn a_wrong_claim_and_its_correction_are_counted() {
    let mut t = drawing_table(50);
    wrong_line_claim(&mut t);
    finish(&mut t);

    assert_eq!(
        last_conduct(&t.session, t.diego),
        Conduct {
            wrong_claims: 1,
            corrected_numbers: 2,
            ..Conduct::default()
        }
    );
}

#[test]
fn a_refused_claim_is_not_counted() {
    let mut t = drawing_table(51);
    assert_eq!(
        t.session
            .claim(t.diego, t.diego_card, Figure::Bingo)
            .map(|_| ()),
        Err(SessionError::LineStillOpen)
    );
    finish(&mut t);

    assert_eq!(last_conduct(&t.session, t.diego).wrong_claims, 0);
}

#[test]
fn host_claims_are_not_counted() {
    let mut random = SeededRandom::new(52);
    let mut session = new_session(1, &mut random);
    let paper = join(&mut session, "Paper");
    let layout = paper_layout(&mut random);
    let card = session.register_physical(paper, layout).unwrap().value;
    start_drawing(&mut session);
    session.draw(&mut random).unwrap();

    let claim = session.claim_as_host(card, Figure::Line).unwrap().value;
    assert!(!claim.correct);
    session.reject_claim(claim.id).unwrap();
    win(&mut session, &mut random, Figure::Bingo);

    assert_eq!(last_conduct(&session, paper), Conduct::default());
}

#[test]
fn only_numbers_that_were_marked_count_as_unmarked() {
    let mut t = drawing_table(53);
    let numbers = undrawn_numbers(&t.session, t.diego_card, 4);
    for &number in &numbers[..3] {
        t.session.mark(t.diego, t.diego_card, number).unwrap();
    }
    for &number in &numbers[1..] {
        t.session.unmark(t.diego, t.diego_card, number).unwrap();
    }
    finish(&mut t);

    assert_eq!(
        last_conduct(&t.session, t.diego),
        Conduct {
            unmarked_numbers: 2,
            ..Conduct::default()
        }
    );
}

#[test]
fn only_releases_made_by_the_player_are_counted() {
    let mut t = table(54);
    let spare = t.session.available_cards();
    for &card in &spare[..3] {
        t.session.reserve(t.diego, card).unwrap();
    }
    t.session.release_own(t.diego, spare[0]).unwrap();
    t.session.release_own(t.diego, spare[1]).unwrap();
    t.session.release(t.diego, spare[2]).unwrap();
    start_drawing(&mut t.session);
    finish(&mut t);

    assert_eq!(last_conduct(&t.session, t.diego).released_cards, 2);
}

#[test]
fn resting_players_are_recorded_when_drawing_starts() {
    let mut t = table(55);
    let eva = join(&mut t.session, "Eva");
    t.session.set_resting(eva, true).unwrap();
    start_drawing(&mut t.session);
    finish(&mut t);

    let record = t.session.game_records().last().unwrap();
    assert_eq!(record.resting, BTreeSet::from([eva]));
}

#[test]
fn a_correction_keeps_the_behaviour_facts() {
    let mut t = drawing_table(56);
    wrong_line_claim(&mut t);
    let winner = win(&mut t.session, &mut t.random, Figure::Bingo);
    let before = last_conduct(&t.session, t.diego);

    t.session.correct_winners(&[], &[winner]).unwrap();

    assert_eq!(before.wrong_claims, 1);
    assert_eq!(last_conduct(&t.session, t.diego), before);
}

#[test]
fn an_aborted_game_discards_its_behaviour_facts() {
    let mut t = drawing_table(57);
    wrong_line_claim(&mut t);

    t.session.abort_game().unwrap();
    start_drawing(&mut t.session);
    finish(&mut t);

    assert_eq!(t.session.game_records().len(), 1);
    assert_eq!(last_conduct(&t.session, t.diego), Conduct::default());
    assert!(
        t.session
            .awards()
            .iter()
            .all(|award| award.kind != AwardKind::Pinocchio)
    );
}

#[test]
fn a_plain_close_draws_no_gala_even_after_a_finished_game() {
    let mut t = drawing_table(58);
    finish(&mut t);

    t.session.close().unwrap();

    assert!(t.session.is_closed());
    assert_eq!(t.session.gala(), None);
}

#[test]
fn closing_with_the_gala_needs_a_finished_game() {
    let mut t = table(58);

    assert_eq!(
        t.session.close_with_gala(&mut t.random),
        Err(SessionError::InvalidSessionState)
    );
    assert!(!t.session.is_closed());
}

#[test]
fn a_closed_session_cannot_start_the_gala() {
    let mut t = drawing_table(58);
    finish(&mut t);
    t.session.close().unwrap();

    assert_eq!(
        t.session.close_with_gala(&mut t.random),
        Err(SessionError::SessionClosed)
    );
    assert_eq!(t.session.gala(), None);
}

#[test]
fn closing_with_the_gala_draws_it() {
    let mut t = drawing_table(59);
    wrong_line_claim(&mut t);
    finish(&mut t);

    t.session.close_with_gala(&mut t.random).unwrap();

    let gala = t.session.gala().unwrap();
    let awards = t.session.awards();
    assert!(!gala.awards.is_empty());
    assert!(gala.awards.iter().all(|award| awards.contains(award)));
    assert!(
        awards
            .iter()
            .any(|award| award.kind == AwardKind::Pinocchio && award.winners == [t.diego])
    );
    let leader = t.session.player_ranking_by_amount()[0];
    assert_eq!(gala.podium[0].player, leader.player);
    assert_eq!(gala.podium[0].won, leader.total_won);
}
