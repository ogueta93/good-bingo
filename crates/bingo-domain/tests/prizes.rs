mod support;

use bingo_domain::{Figure, Money, PlayerId, Session, SessionConfig, SessionError};
use support::*;

#[test]
fn pool_is_cards_held_times_price() {
    let mut random = SeededRandom::new(1);
    let config = SessionConfig::new(euros(150), 20, 70).unwrap();
    let mut session = Session::create(config, 7, &mut random).unwrap().value;
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 24, &mut random).unwrap();
    session.quick_pick(alejandro, 12, &mut random).unwrap();
    let donor = new_session(1, &mut SeededRandom::new(77));
    session
        .register_physical(
            alejandro,
            donor.card(donor.available_cards()[0]).unwrap().layout(),
        )
        .unwrap();

    let pool = start_drawing(&mut session);

    assert_eq!(pool, euros(5_550));
    assert_eq!(session.prize_pool(), euros(5_550));
}

#[test]
fn kept_cards_are_paid_again() {
    let mut random = SeededRandom::new(2);
    let mut session = new_session(2, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 4, &mut random).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);
    session.open_next_game().unwrap();

    let pool = start_drawing(&mut session);

    assert_eq!(pool, euros(400));
}

#[test]
fn settlement_lists_winners_and_host_share() {
    let mut random = SeededRandom::new(3);
    let mut session = new_session(2, &mut random);
    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    session.quick_pick(diego, 5, &mut random).unwrap();
    session.quick_pick(alejandro, 5, &mut random).unwrap();
    start_drawing(&mut session);

    let line_card = win(&mut session, &mut random, Figure::Line);
    let bingo_card = win(&mut session, &mut random, Figure::Bingo);

    let settlement = session.settlement().unwrap().clone();
    assert_eq!(settlement.pool, euros(1_000));
    assert_eq!(settlement.payouts.len(), 2);
    let line = settlement
        .payouts
        .iter()
        .find(|p| p.figure == Figure::Line)
        .unwrap();
    let bingo = settlement
        .payouts
        .iter()
        .find(|p| p.figure == Figure::Bingo)
        .unwrap();
    assert_eq!((line.card, line.amount), (line_card, euros(200)));
    assert_eq!((bingo.card, bingo.amount), (bingo_card, euros(700)));
    assert_eq!(settlement.host_share, euros(100));
    let paid: Money = settlement.payouts.iter().map(|p| p.amount).sum();
    assert_eq!(paid + settlement.host_share, settlement.pool);
}

#[test]
fn bingo_before_any_line_takes_the_line_prize() {
    let mut random = SeededRandom::new(4);
    let mut session = new_session(1, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 2, &mut random).unwrap();
    start_drawing(&mut session);

    let bingo_card = win(&mut session, &mut random, Figure::Bingo);
    session.correct_winners(&[], &[bingo_card]).unwrap();

    let settlement = session.settlement().unwrap();
    assert_eq!(settlement.payouts.len(), 1);
    assert_eq!(settlement.payouts[0].amount, euros(180));
    assert_eq!(settlement.host_share, euros(20));
}

fn rounding_session(seed: u64, price_cents: u64) -> (Session, SeededRandom) {
    let mut random = SeededRandom::new(seed);
    let config = SessionConfig::new(euros(price_cents), 20, 70)
        .unwrap()
        .with_rounding(true);
    let session = Session::create(config, 2, &mut random).unwrap().value;
    (session, random)
}

#[test]
fn extra_pot_joins_the_pool_and_is_emptied() {
    let (mut session, mut random) = rounding_session(5, 37);
    let ana = join(&mut session, "Ana");
    let bea = join(&mut session, "Bea");
    session.quick_pick(ana, 3, &mut random).unwrap();
    session.quick_pick(bea, 1, &mut random).unwrap();
    session.set_extra_pot(euros(13)).unwrap();
    assert_eq!(session.extra_pot(), euros(13));

    let pool = start_drawing(&mut session);

    assert_eq!(pool, euros(161));
    assert_eq!(session.extra_pot(), Money::ZERO);
}

#[test]
fn host_sets_the_extra_pot_only_during_card_selection() {
    let (mut session, mut random) = rounding_session(6, 100);
    let ana = join(&mut session, "Ana");
    session.quick_pick(ana, 1, &mut random).unwrap();
    let outcome = session.set_extra_pot(euros(150)).unwrap();
    assert_eq!(
        outcome.events,
        vec![bingo_domain::SessionEvent::ExtraPotChanged { amount: euros(150) }]
    );
    session.set_extra_pot(Money::ZERO).unwrap();
    assert_eq!(session.extra_pot(), Money::ZERO);
    session.set_extra_pot(euros(150)).unwrap();

    assert_eq!(start_drawing(&mut session), euros(250));
    assert_eq!(
        session.set_extra_pot(euros(10)),
        Err(SessionError::SelectionClosed)
    );
}

#[test]
fn rounded_prizes_carry_the_rest_over_to_the_next_game() {
    let (mut session, mut random) = rounding_session(7, 37);
    let ana = join(&mut session, "Ana");
    let bea = join(&mut session, "Bea");
    session.quick_pick(ana, 3, &mut random).unwrap();
    session.quick_pick(bea, 1, &mut random).unwrap();
    session.set_extra_pot(euros(13)).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);

    let settlement = session.settlement().unwrap().clone();
    for figure in [Figure::Line, Figure::Bingo] {
        for player in [ana, bea] {
            let total: Money = settlement
                .payouts
                .iter()
                .filter(|payout| payout.figure == figure && payout.player == player)
                .map(|payout| payout.amount)
                .sum();
            assert_eq!(total.cents() % 5, 0);
        }
    }
    let paid: Money = settlement.payouts.iter().map(|p| p.amount).sum();
    assert_eq!(
        paid + settlement.host_share + settlement.carry_over,
        euros(161)
    );
    assert!(settlement.carry_over > Money::ZERO);

    session.open_next_game().unwrap();
    assert_eq!(session.extra_pot(), settlement.carry_over);
}

#[test]
fn without_rounding_nothing_is_carried_over() {
    let mut random = SeededRandom::new(8);
    let mut session = Session::create(config(37), 2, &mut random).unwrap().value;
    let ana = join(&mut session, "Ana");
    session.quick_pick(ana, 3, &mut random).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);

    assert_eq!(session.settlement().unwrap().carry_over, Money::ZERO);
    session.open_next_game().unwrap();
    assert_eq!(session.extra_pot(), Money::ZERO);
}

#[test]
fn session_totals_count_the_extra_pot_once() {
    let (mut session, mut random) = rounding_session(9, 100);
    let ana: PlayerId = join(&mut session, "Ana");
    session.quick_pick(ana, 2, &mut random).unwrap();
    session.set_extra_pot(euros(50)).unwrap();
    start_drawing(&mut session);
    win(&mut session, &mut random, Figure::Bingo);
    let carry_over = session.settlement().unwrap().carry_over;
    session.open_next_game().unwrap();
    assert_eq!(start_drawing(&mut session), euros(200) + carry_over);
    win(&mut session, &mut random, Figure::Bingo);

    let records = session.game_records();
    assert_eq!(records[0].prize_pool, euros(200));
    assert_eq!(records[1].prize_pool, euros(200));
    assert_eq!(session.totals().total_pools, euros(400));
}
