mod support;

use bingo_domain::{Figure, Money, Session, SessionConfig};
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

    let pool = session.start_drawing().unwrap().value;

    assert_eq!(pool, euros(5_550));
    assert_eq!(session.prize_pool(), euros(5_550));
}

#[test]
fn kept_cards_are_paid_again() {
    let mut random = SeededRandom::new(2);
    let mut session = new_session(2, &mut random);
    let player = join(&mut session, "Diego");
    session.quick_pick(player, 4, &mut random).unwrap();
    session.start_drawing().unwrap();
    win(&mut session, &mut random, Figure::Bingo);
    session.open_next_game().unwrap();

    let pool = session.start_drawing().unwrap().value;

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
    session.start_drawing().unwrap();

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
    session.start_drawing().unwrap();

    let bingo_card = win(&mut session, &mut random, Figure::Bingo);
    session.correct_winners(&[], &[bingo_card]).unwrap();

    let settlement = session.settlement().unwrap();
    assert_eq!(settlement.payouts.len(), 1);
    assert_eq!(settlement.payouts[0].amount, euros(180));
    assert_eq!(settlement.host_share, euros(20));
}
