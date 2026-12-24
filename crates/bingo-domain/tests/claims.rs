mod support;

use bingo_domain::{
    BallNumber, CardId, ClaimStatus, Figure, GamePhase, PlayerId, Session, SessionError,
    SessionEvent, WinProbabilityEstimator,
};
use support::*;

struct Table {
    session: Session,
    random: SeededRandom,
    diego: PlayerId,
    alejandro: PlayerId,
    diego_card: CardId,
    alejandro_card: CardId,
}

fn table(seed: u64) -> Table {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let cards = session.available_cards();
    session.reserve(diego, cards[0]).unwrap();
    session.reserve(alejandro, cards[1]).unwrap();
    start_drawing(&mut session);
    Table {
        session,
        random,
        diego,
        alejandro,
        diego_card: cards[0],
        alejandro_card: cards[1],
    }
}

fn physical_table(seed: u64) -> (Session, SeededRandom, CardId) {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let donor = new_session(1, &mut SeededRandom::new(seed + 1_000));
    let player = join(&mut session, "Paper");
    let layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let card = session.register_physical(player, layout).unwrap().value;
    start_drawing(&mut session);
    (session, random, card)
}

fn drawn_number_on(session: &Session, card: CardId) -> Option<BallNumber> {
    session
        .card(card)
        .unwrap()
        .numbers()
        .intersection(session.drum().drawn())
        .iter()
        .next()
}

fn draw_until_card_has_drawn_number(t: &mut Table) -> BallNumber {
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        drawn_number_on(s, card).is_some()
    });
    drawn_number_on(&t.session, card).unwrap()
}

#[test]
fn marking_a_drawn_number_on_own_card() {
    let mut t = table(1);
    let number = draw_until_card_has_drawn_number(&mut t);
    t.session.mark(t.diego, t.diego_card, number).unwrap();
    assert!(t.session.marks_of(t.diego_card).contains(number));
}

#[test]
fn marking_an_undrawn_number() {
    let mut t = table(2);
    let undrawn = t
        .session
        .card(t.diego_card)
        .unwrap()
        .numbers()
        .iter()
        .next()
        .unwrap();
    t.session.mark(t.diego, t.diego_card, undrawn).unwrap();
    assert!(t.session.marks_of(t.diego_card).contains(undrawn));
}

#[test]
fn marking_a_number_not_on_the_card_is_rejected() {
    let mut t = table(3);
    let card_numbers = t.session.card(t.diego_card).unwrap().numbers();
    let foreign = BallNumber::all()
        .find(|n| !card_numbers.contains(*n))
        .unwrap();
    assert_eq!(
        t.session.mark(t.diego, t.diego_card, foreign),
        Err(SessionError::NumberNotOnCard)
    );
}

#[test]
fn marking_another_players_card_is_rejected() {
    let mut t = table(4);
    let number = draw_until_card_has_drawn_number(&mut t);
    assert_eq!(
        t.session.mark(t.alejandro, t.diego_card, number),
        Err(SessionError::CardNotOwned(t.diego_card))
    );
}

#[test]
fn unmarking_a_number() {
    let mut t = table(5);
    let number = draw_until_card_has_drawn_number(&mut t);
    t.session.mark(t.diego, t.diego_card, number).unwrap();
    t.session.unmark(t.diego, t.diego_card, number).unwrap();
    assert!(!t.session.marks_of(t.diego_card).contains(number));
}

#[test]
fn physical_cards_cannot_be_marked_in_the_app() {
    let (mut session, mut random, card) = physical_table(6);
    let holder = holder_of(&session, card);
    draw_until(&mut session, &mut random, |s| {
        drawn_number_on(s, card).is_some()
    });
    let number = drawn_number_on(&session, card).unwrap();
    assert_eq!(
        session.mark(holder, card, number),
        Err(SessionError::PhysicalCardNotMarkable)
    );
}

#[test]
fn player_progress_matches_the_best_card() {
    let mut t = table(7);
    for _ in 0..20 {
        t.session.draw(&mut t.random).unwrap();
    }
    let card = t.session.card_progress(t.diego_card).unwrap();
    assert_eq!(t.session.player_progress(t.diego), card);
    let drawn_on_card = t
        .session
        .card(t.diego_card)
        .unwrap()
        .numbers()
        .intersection(t.session.drum().drawn())
        .len();
    assert_eq!(usize::from(card.bingo), drawn_on_card * 100 / 15);
}

#[test]
fn complete_figure_without_claim_awards_nothing() {
    let mut t = table(8);
    draw_until(&mut t.session, &mut t.random, |s| {
        first_card_with(s, Figure::Line).is_some()
    });
    t.session.draw(&mut t.random).unwrap();
    assert!(t.session.is_figure_open(Figure::Line));
    assert!(t.session.claims().is_empty());
    assert!(t.session.settlement().is_none());
}

#[test]
fn claim_records_the_current_ball() {
    let mut t = table(9);
    for _ in 0..9 {
        t.session.draw(&mut t.random).unwrap();
    }
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    assert_eq!(claim.position.value(), 9);
    assert_eq!(claim.player, t.diego);
}

#[test]
fn host_claims_for_a_physical_card() {
    let (mut session, mut random, card) = physical_table(10);
    win(&mut session, &mut random, Figure::Line);
    let claim = session.claim_as_host(card, Figure::Bingo).unwrap().value;
    assert_eq!(claim.card, card);
    assert_eq!(claim.status, ClaimStatus::Pending);
}

#[test]
fn player_cannot_claim_for_a_physical_card() {
    let (mut session, _, card) = physical_table(11);
    let holder = holder_of(&session, card);
    assert_eq!(
        session.claim(holder, card, Figure::Line),
        Err(SessionError::HostOnlyClaim)
    );
}

#[test]
fn line_claim_after_line_is_resolved_is_rejected() {
    let mut t = table(12);
    win(&mut t.session, &mut t.random, Figure::Line);
    assert_eq!(
        t.session.claim(t.alejandro, t.alejandro_card, Figure::Line),
        Err(SessionError::FigureClosed)
    );
}

#[test]
fn no_ball_is_drawn_while_a_claim_waits() {
    let mut t = table(13);
    t.session.draw(&mut t.random).unwrap();
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    let drawn = t.session.drum().position();
    assert_eq!(
        t.session.draw(&mut t.random),
        Err(SessionError::ClaimsPending)
    );
    assert_eq!(t.session.drum().position(), drawn);
    t.session.reject_claim(claim.id).unwrap();
    assert!(t.session.draw(&mut t.random).is_ok());
}

fn undrawn_number_on(session: &Session, card: CardId) -> BallNumber {
    session
        .card(card)
        .unwrap()
        .numbers()
        .difference(session.drum().drawn())
        .iter()
        .next()
        .unwrap()
}

#[test]
fn a_card_under_review_cannot_be_marked() {
    let mut t = table(26);
    let number = draw_until_card_has_drawn_number(&mut t);
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    assert_eq!(
        t.session.mark(t.diego, t.diego_card, number),
        Err(SessionError::CardUnderReview(t.diego_card))
    );
    assert_eq!(
        t.session.unmark(t.diego, t.diego_card, number),
        Err(SessionError::CardUnderReview(t.diego_card))
    );
    assert!(t.session.marks_of(t.diego_card).is_empty());

    t.session.reject_claim(claim.id).unwrap();
    let undrawn = undrawn_number_on(&t.session, t.diego_card);
    t.session.mark(t.diego, t.diego_card, undrawn).unwrap();
    assert!(t.session.marks_of(t.diego_card).contains(undrawn));
}

#[test]
fn a_card_has_one_waiting_claim_per_figure() {
    let mut t = table(26);
    draw_until_card_has_drawn_number(&mut t);
    let first = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;

    let under_review = Err(SessionError::CardUnderReview(t.diego_card));
    let by_player = t.session.claim(t.diego, t.diego_card, Figure::Line);
    assert_eq!(by_player.map(|_| ()), under_review);
    let by_host = t.session.claim_as_host(t.diego_card, Figure::Line);
    assert_eq!(by_host.map(|_| ()), under_review);
    assert_eq!(t.session.claims().len(), 1);

    t.session.reject_claim(first.id).unwrap();
    assert!(t.session.claim(t.diego, t.diego_card, Figure::Line).is_ok());
}

#[test]
fn claims_record_the_marks_of_their_card() {
    let mut t = table(27);
    let drawn = draw_until_card_has_drawn_number(&mut t);
    let undrawn = undrawn_number_on(&t.session, t.diego_card);
    t.session.mark(t.diego, t.diego_card, drawn).unwrap();
    t.session.mark(t.diego, t.diego_card, undrawn).unwrap();
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    assert_eq!(claim.marks, t.session.marks_of(t.diego_card));
    assert_eq!(claim.marks.len(), 2);
    assert!(!claim.correct);
}

#[test]
fn rejecting_a_claim_only_unmarks_the_wrong_marks_of_its_card() {
    let mut t = table(28);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card(card)
            .unwrap()
            .numbers()
            .intersection(s.drum().drawn())
            .len()
            >= 2
    });
    let on_card_drawn: Vec<BallNumber> = t
        .session
        .card(card)
        .unwrap()
        .numbers()
        .intersection(t.session.drum().drawn())
        .iter()
        .collect();
    let undrawn = undrawn_number_on(&t.session, card);
    t.session.mark(t.diego, card, on_card_drawn[0]).unwrap();
    t.session.mark(t.diego, card, undrawn).unwrap();
    let claim = t.session.claim(t.diego, card, Figure::Line).unwrap().value;

    let outcome = t.session.reject_claim(claim.id).unwrap();

    let marks: Vec<BallNumber> = t.session.marks_of(card).iter().collect();
    assert_eq!(marks, vec![on_card_drawn[0]]);
    assert!(outcome.events.contains(&SessionEvent::NumberUnmarked {
        card,
        number: undrawn
    }));
    assert!(
        !outcome
            .events
            .iter()
            .any(|event| matches!(event, SessionEvent::NumberMarked { .. }))
    );
}

#[test]
fn unpaid_players_have_no_win_probability() {
    let mut random = SeededRandom::new(29);
    let mut session = new_session(1, &mut random);
    let ana = join(&mut session, "Ana");
    let bea = join(&mut session, "Bea");
    session.quick_pick(ana, 2, &mut random).unwrap();
    session.quick_pick(bea, 2, &mut random).unwrap();
    session.set_paid(ana, true).unwrap();
    session.start_drawing().unwrap();

    let probabilities = session
        .win_probabilities(&WinProbabilityEstimator::new(100), &mut random)
        .unwrap();

    assert_eq!(probabilities.bingo.keys().collect::<Vec<_>>(), vec![&ana]);
    assert!((probabilities.bingo[&ana] - 100.0).abs() < 1e-6);
}

#[test]
fn valid_line_claim_with_drawn_and_marked_row() {
    let mut t = table(14);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    mark_drawn_numbers(&mut t.session, card);
    let claim = t.session.claim(t.diego, card, Figure::Line).unwrap().value;
    assert_eq!(claim.status, ClaimStatus::Pending);
    assert!(claim.correct);
}

#[test]
fn complete_but_unmarked_row_is_correct() {
    let mut t = table(15);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    let claim = t.session.claim(t.diego, card, Figure::Line).unwrap().value;
    assert_eq!(claim.status, ClaimStatus::Pending);
    assert!(claim.correct);
}

#[test]
fn incomplete_bingo_marked_with_an_undrawn_number_is_incorrect() {
    let mut t = table(16);
    let card = t.diego_card;
    let numbers = t.session.card(card).unwrap().numbers();
    t.session.draw(&mut t.random).unwrap();
    let line = t.session.claim(t.diego, card, Figure::Line).unwrap().value;
    t.session.pause().unwrap();
    t.session.reject_claim(line.id).unwrap();
    t.session.resume().unwrap();
    win(&mut t.session, &mut t.random, Figure::Line);
    assert!(numbers.intersection(t.session.drum().drawn()).len() < 15);
    for number in numbers.iter() {
        t.session.mark(t.diego, card, number).unwrap();
    }
    let claim = t.session.claim(t.diego, card, Figure::Bingo).unwrap().value;
    assert_eq!(claim.status, ClaimStatus::Pending);
    assert!(!claim.correct);
}

#[test]
fn bingo_claimed_before_the_line_is_rejected() {
    let mut t = table(30);
    t.session.draw(&mut t.random).unwrap();
    assert_eq!(
        t.session.claim(t.diego, t.diego_card, Figure::Bingo),
        Err(SessionError::LineStillOpen)
    );
    assert_eq!(
        t.session.claim_as_host(t.diego_card, Figure::Bingo),
        Err(SessionError::LineStillOpen)
    );
    assert!(t.session.claims().is_empty());
}

#[test]
fn host_rejects_a_wrong_line() {
    let mut t = table(31);
    t.session.draw(&mut t.random).unwrap();
    let claim = t
        .session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap()
        .value;
    assert!(!claim.correct);
    t.session.pause().unwrap();
    assert_eq!(
        t.session.resolve(Figure::Line, &[claim.id]),
        Err(SessionError::ClaimNotCorrect)
    );
    let outcome = t.session.reject_claim(claim.id).unwrap();
    assert_eq!(outcome.value.status, ClaimStatus::Rejected);
    assert!(t.session.is_figure_open(Figure::Line));
    assert!(t.session.resume().is_ok());
    assert_eq!(
        t.session.reject_claim(claim.id),
        Err(SessionError::InvalidClaim)
    );
}

#[test]
fn physical_claim_is_correct_without_marks() {
    let (mut session, mut random, card) = physical_table(17);
    draw_until(&mut session, &mut random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    let claim = session.claim_as_host(card, Figure::Line).unwrap().value;
    assert!(claim.correct);
}

#[test]
fn invalid_claim_has_no_effect_on_the_game() {
    let mut t = table(18);
    t.session.draw(&mut t.random).unwrap();
    t.session
        .claim(t.diego, t.diego_card, Figure::Line)
        .unwrap();
    assert_eq!(t.session.game_phase(), GamePhase::Drawing);
    assert!(t.session.is_figure_open(Figure::Line));
    assert!(t.session.is_figure_open(Figure::Bingo));
    assert!(t.session.suggested_winners(Figure::Line).is_empty());
}

#[test]
fn resolving_while_drawing() {
    let mut t = table(19);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    mark_drawn_numbers(&mut t.session, card);
    let claim = t.session.claim(t.diego, card, Figure::Line).unwrap().value;
    t.session.resolve(Figure::Line, &[claim.id]).unwrap();
    assert_eq!(t.session.game_phase(), GamePhase::Drawing);
    assert!(!t.session.is_figure_open(Figure::Line));
}

#[test]
fn line_resolution_lets_the_game_resume() {
    let mut t = table(21);
    win(&mut t.session, &mut t.random, Figure::Line);
    assert_eq!(t.session.game_phase(), GamePhase::Drawing);
    assert!(!t.session.is_figure_open(Figure::Line));
}

#[test]
fn bingo_resolution_finishes_the_game() {
    let mut t = table(22);
    win(&mut t.session, &mut t.random, Figure::Bingo);
    assert_eq!(t.session.game_phase(), GamePhase::Finished);
    assert!(!t.session.is_figure_open(Figure::Line));
}

#[test]
fn win_probabilities_follow_the_drum() {
    let mut t = table(23);
    let estimator = WinProbabilityEstimator::new(1_000);
    let start = t
        .session
        .win_probabilities(&estimator, &mut t.random)
        .unwrap();
    assert_eq!(start.bingo.len(), 2);
    assert!(start.line.is_some());

    let card = t.diego_card;
    let others = t.alejandro_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().bingo == 100 || s.card_progress(others).unwrap().bingo == 100
    });
    let end = t
        .session
        .win_probabilities(&estimator, &mut t.random)
        .unwrap();
    let total: f64 = end.bingo.values().sum();
    assert!((total - 100.0).abs() < 1e-6);
    assert!(end.bingo.values().any(|p| *p >= 50.0));
}

#[test]
fn certain_win_without_claim_awards_nothing() {
    let mut t = table(24);
    win(&mut t.session, &mut t.random, Figure::Line);
    let card = t.diego_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(card).unwrap().bingo == 100
    });
    let estimator = WinProbabilityEstimator::new(200);
    let probabilities = t
        .session
        .win_probabilities(&estimator, &mut t.random)
        .unwrap();
    assert!(probabilities.bingo[&t.diego] >= 50.0);
    assert_eq!(t.session.game_phase(), GamePhase::Drawing);
    assert!(t.session.settlement().is_none());

    let other = t.alejandro_card;
    draw_until(&mut t.session, &mut t.random, |s| {
        s.card_progress(other).unwrap().bingo == 100
    });
    mark_drawn_numbers(&mut t.session, other);
    let claim = t
        .session
        .claim(t.alejandro, other, Figure::Bingo)
        .unwrap()
        .value;
    t.session.pause().unwrap();
    t.session.resolve(Figure::Bingo, &[claim.id]).unwrap();
    assert_eq!(
        t.session.settlement().unwrap().payouts[0].player,
        t.alejandro
    );
}

#[test]
fn probabilities_after_line_resolution_report_only_bingo() {
    let mut t = table(25);
    win(&mut t.session, &mut t.random, Figure::Line);
    let estimator = WinProbabilityEstimator::new(200);
    let probabilities = t
        .session
        .win_probabilities(&estimator, &mut t.random)
        .unwrap();
    assert!(probabilities.line.is_none());
}

fn paper_held_pool_table(seed: u64) -> (Session, SeededRandom, CardId) {
    let mut random = SeededRandom::new(seed);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Paper");
    let pool_card = session.available_cards()[0];
    let layout = session.card(pool_card).unwrap().layout();
    session.register_physical(player, layout).unwrap();
    start_drawing(&mut session);
    (session, random, pool_card)
}

#[test]
fn paper_held_pool_cards_cannot_be_marked_in_the_app() {
    let (mut session, mut random, card) = paper_held_pool_table(40);
    let holder = holder_of(&session, card);
    draw_until(&mut session, &mut random, |s| {
        drawn_number_on(s, card).is_some()
    });
    let number = drawn_number_on(&session, card).unwrap();
    assert_eq!(
        session.mark(holder, card, number),
        Err(SessionError::PhysicalCardNotMarkable)
    );
}

#[test]
fn only_the_host_claims_for_a_paper_held_pool_card() {
    let (mut session, mut random, card) = paper_held_pool_table(41);
    let holder = holder_of(&session, card);
    assert_eq!(
        session.claim(holder, card, Figure::Line),
        Err(SessionError::HostOnlyClaim)
    );
    draw_until(&mut session, &mut random, |s| {
        s.card_progress(card).unwrap().line == 100
    });
    let claim = session.claim_as_host(card, Figure::Line).unwrap().value;
    assert_eq!(claim.status, ClaimStatus::Pending);
    assert!(claim.correct);
}
