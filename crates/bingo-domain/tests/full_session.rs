mod support;

use bingo_domain::{
    CardState, Figure, GamePhase, Money, Session, SessionConfig, SessionEvent,
    WinProbabilityEstimator,
};
use support::*;

#[test]
fn a_session_of_several_games() {
    let mut random = SeededRandom::new(2026);
    let estimator = WinProbabilityEstimator::new(1_000);
    let config = SessionConfig::new(euros(100), 20, 70).unwrap();
    let mut session = Session::create(config, 10, &mut random).unwrap().value;

    let diego = join(&mut session, "Diego");
    let alejandro = join(&mut session, "Alejandro");
    let paper = join(&mut session, "Paper");
    let diego_cards = session.quick_pick(diego, 6, &mut random).unwrap().value;
    let chosen = session.available_cards()[0];
    session.reserve(alejandro, chosen).unwrap();
    session.quick_pick(alejandro, 3, &mut random).unwrap();
    let donor = new_session(1, &mut SeededRandom::new(1));
    let paper_layout = donor.card(donor.available_cards()[0]).unwrap().layout();
    let paper_card = session
        .register_physical(paper, paper_layout)
        .unwrap()
        .value;

    let mut games = 0;
    let mut pools = Money::ZERO;
    for game in 1..=3 {
        if game > 1 {
            session.open_next_game().unwrap();
        }
        if game == 2 {
            session.release(diego, diego_cards[0]).unwrap();
            session.release(paper, paper_card).unwrap();
            assert_eq!(session.card_state(paper_card).unwrap(), CardState::Inactive);
            session
                .change_configuration(SessionConfig::new(euros(200), 30, 60).unwrap())
                .unwrap();
        }
        if game == 3 {
            let again = session
                .register_physical(paper, paper_layout)
                .unwrap()
                .value;
            assert_eq!(again, paper_card);
        }

        let pool = start_drawing(&mut session);
        pools += pool;
        for _ in 0..10 {
            session.draw(&mut random).unwrap();
        }
        let probabilities = session.win_probabilities(&estimator, &mut random).unwrap();
        let line_total: f64 = probabilities.line.unwrap().values().sum();
        assert!((line_total - 100.0).abs() < 1e-6);

        win(&mut session, &mut random, Figure::Line);
        let resolution = {
            draw_until(&mut session, &mut random, |s| {
                first_card_with(s, Figure::Bingo).is_some()
            });
            let card = first_card_with(&session, Figure::Bingo).unwrap();
            mark_drawn_numbers(&mut session, card);
            let claim = claim(&mut session, card, Figure::Bingo);
            session.pause().unwrap();
            session.resolve(Figure::Bingo, &[claim]).unwrap()
        };
        assert!(
            resolution
                .events
                .iter()
                .any(|event| matches!(event, SessionEvent::GameFinished { .. }))
        );
        assert_eq!(session.game_phase(), GamePhase::Finished);
        games += 1;
    }

    session.close(&mut random).unwrap();

    let totals = session.totals();
    assert_eq!(totals.games_played, games);
    assert_eq!(totals.total_pools, pools);
    assert_eq!(totals.total_prizes + totals.total_host_share, pools);
    assert_eq!(session.game_records()[1].card_price, euros(200));
    assert_eq!(session.card_stats_of(paper_card).games_played, 2);
    assert_eq!(session.card_stats_of(diego_cards[0]).games_played, 1);
    let spent: Money = session
        .player_stats()
        .iter()
        .map(|stats| stats.total_spent)
        .sum();
    assert_eq!(spent, pools);
    let won: Money = session
        .player_stats()
        .iter()
        .map(|stats| stats.total_won)
        .sum();
    assert_eq!(won, totals.total_prizes);
}
