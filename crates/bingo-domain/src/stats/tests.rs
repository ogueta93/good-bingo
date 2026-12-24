use super::*;
use std::collections::{BTreeMap, BTreeSet};

fn euros(cents: u64) -> Money {
    Money::from_cents(cents)
}

fn card(id: u32) -> CardId {
    CardId::new(id)
}

fn player(id: u32) -> PlayerId {
    PlayerId::new(id)
}

fn payout(card_id: u32, player_id: u32, figure: Figure, cents: u64) -> Payout {
    Payout {
        card: card(card_id),
        player: player(player_id),
        figure,
        amount: euros(cents),
    }
}

fn record(number: u32, price: u64, cards: &[(u32, u32)], payouts: Vec<Payout>) -> GameRecord {
    let prize_pool = euros(price * cards.len() as u64);
    let paid: Money = payouts.iter().map(|payout| payout.amount).sum();
    let mut game = GameNumber::FIRST;
    for _ in 1..number {
        game = game.next();
    }
    GameRecord {
        number: game,
        card_price: euros(price),
        prize_pool,
        draw_history: Vec::new(),
        cards: cards.iter().map(|&(c, p)| (card(c), player(p))).collect(),
        payouts,
        host_share: euros(prize_pool.cents().saturating_sub(paid.cents())),
        line_balls: None,
        bingo_balls: None,
        conduct: BTreeMap::new(),
        resting: BTreeSet::new(),
    }
}

fn highlights_of(ledger: &SessionLedger, player: PlayerId) -> PlayerHighlights {
    ledger.player_highlights(&ledger.player_stats_of(player), &ledger.player_stats())
}

#[test]
fn card_played_by_two_players_accumulates_its_history() {
    let mut ledger = SessionLedger::default();
    ledger.append(record(
        1,
        100,
        &[(7, 1), (8, 2)],
        vec![
            payout(7, 1, Figure::Line, 40),
            payout(8, 2, Figure::Bingo, 140),
        ],
    ));
    ledger.append(record(
        2,
        100,
        &[(7, 2), (9, 3)],
        vec![payout(7, 2, Figure::Bingo, 140)],
    ));

    let stats = ledger.card_stats_of(card(7));
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.lines_won, 1);
    assert_eq!(stats.bingos_won, 1);
    assert_eq!(stats.total_won, euros(180));
}

#[test]
fn unknown_card_has_empty_stats() {
    let ledger = SessionLedger::default();
    assert_eq!(ledger.card_stats_of(card(99)).games_played, 0);
}

#[test]
fn player_balance() {
    let mut ledger = SessionLedger::default();
    let cards = [(1, 1), (2, 1), (3, 1), (4, 2)];
    ledger.append(record(
        1,
        100,
        &cards,
        vec![payout(1, 1, Figure::Line, 500)],
    ));
    ledger.append(record(2, 100, &cards, vec![]));

    let stats = ledger.player_stats_of(player(1));
    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.cards_played, 6);
    assert_eq!(stats.total_spent, euros(600));
    assert_eq!(stats.total_won, euros(500));
    assert_eq!(stats.lines_won, 1);
    assert_eq!(stats.net_balance().cents(), -100);
}

#[test]
fn session_totals() {
    let mut ledger = SessionLedger::default();
    for number in 1..=3 {
        ledger.append(record(
            number,
            100,
            &[(1, 1), (2, 2)],
            vec![payout(1, 1, Figure::Bingo, 150)],
        ));
    }
    let totals = ledger.totals();
    assert_eq!(totals.games_played, 3);
    assert_eq!(totals.total_pools, euros(600));
    assert_eq!(totals.total_prizes, euros(450));
    assert_eq!(totals.total_host_share, euros(150));
}

#[test]
fn most_awarded_card_ranks_first() {
    let mut ledger = SessionLedger::default();
    ledger.append(record(
        1,
        100,
        &[(17, 1), (3, 2)],
        vec![
            payout(17, 1, Figure::Line, 10),
            payout(17, 1, Figure::Bingo, 10),
        ],
    ));
    ledger.append(record(
        2,
        100,
        &[(17, 1), (3, 2)],
        vec![
            payout(17, 1, Figure::Line, 10),
            payout(3, 2, Figure::Bingo, 500),
        ],
    ));
    assert_eq!(ledger.card_ranking_by_prizes()[0].card, card(17));
    assert_eq!(ledger.card_ranking_by_amount()[0].card, card(3));
    assert_eq!(ledger.player_ranking_by_prizes()[0].player, player(1));
    assert_eq!(ledger.player_ranking_by_amount()[0].player, player(2));
}

#[test]
fn tied_cards_are_ordered_by_identifier() {
    let mut ledger = SessionLedger::default();
    ledger.append(record(
        1,
        100,
        &[(12, 1), (4, 2)],
        vec![
            payout(12, 1, Figure::Line, 50),
            payout(4, 2, Figure::Line, 50),
        ],
    ));
    ledger.append(record(
        2,
        100,
        &[(12, 1), (4, 2)],
        vec![
            payout(12, 1, Figure::Bingo, 50),
            payout(4, 2, Figure::Bingo, 50),
        ],
    ));
    let by_prizes: Vec<CardId> = ledger
        .card_ranking_by_prizes()
        .iter()
        .map(|s| s.card)
        .collect();
    let by_amount: Vec<CardId> = ledger
        .card_ranking_by_amount()
        .iter()
        .map(|s| s.card)
        .collect();
    assert_eq!(by_prizes, vec![card(4), card(12)]);
    assert_eq!(by_amount, vec![card(4), card(12)]);
}

fn played(record: GameRecord, line_balls: Option<u32>, bingo_balls: u32) -> GameRecord {
    GameRecord {
        line_balls,
        bingo_balls: Some(bingo_balls),
        ..record
    }
}

fn ledger(records: Vec<GameRecord>) -> SessionLedger {
    let mut ledger = SessionLedger::default();
    for record in records {
        ledger.append(record);
    }
    ledger
}

fn balls(numbers: &[u8]) -> Vec<BallNumber> {
    numbers
        .iter()
        .map(|&number| BallNumber::new(number).unwrap())
        .collect()
}

#[test]
fn no_games_have_no_highlights() {
    assert_eq!(
        ledger(Vec::new()).game_highlights(),
        GameHighlights::default()
    );
}

#[test]
fn game_highlights_over_three_games() {
    let ledger = ledger(vec![
        played(record(1, 100, &[(1, 1); 10], Vec::new()), Some(18), 48),
        played(record(2, 100, &[(1, 1); 14], Vec::new()), None, 61),
        played(record(3, 100, &[(1, 1); 12], Vec::new()), Some(21), 48),
    ]);

    let highlights = ledger.game_highlights();

    assert_eq!(highlights.biggest_pool, euros(1400));
    assert_eq!(highlights.average_pool, euros(1200));
    assert_eq!(
        highlights
            .fastest
            .map(|game| (game.game.value(), game.balls)),
        Some((1, 48))
    );
    assert_eq!(
        highlights
            .slowest
            .map(|game| (game.game.value(), game.balls)),
        Some((2, 61))
    );
    assert_eq!(highlights.average_line_balls_tenths, Some(195));
    assert_eq!(highlights.average_bingo_balls_tenths, Some(523));
}

#[test]
fn numbers_are_counted_over_every_game() {
    let first = GameRecord {
        draw_history: balls(&[7, 3, 90]),
        ..record(1, 100, &[], Vec::new())
    };
    let second = GameRecord {
        draw_history: balls(&[7, 1]),
        ..record(2, 100, &[], Vec::new())
    };

    let draws = ledger(vec![first, second]).number_frequencies();

    assert_eq!(draws[6], 2);
    assert_eq!(draws[0], 1);
    assert_eq!(draws[2], 1);
    assert_eq!(draws[89], 1);
    assert_eq!(draws.iter().sum::<u32>(), 5);
}

#[test]
fn biggest_prize_adds_up_the_cards_that_won_one_figure() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(4, 1), (7, 1)],
        vec![
            payout(4, 1, Figure::Line, 400),
            payout(7, 1, Figure::Line, 400),
            payout(4, 1, Figure::Bingo, 600),
        ],
    )]);

    let highlights = highlights_of(&ledger, player(1));

    assert_eq!(highlights.biggest_prize, Some(euros(800)));
    assert_eq!(highlights.best_card, Some((card(4), euros(1000))));
    assert_eq!(highlights.position, 1);
}

#[test]
fn best_card_ties_go_to_the_lowest_card() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(9, 1), (3, 1)],
        vec![
            payout(9, 1, Figure::Line, 200),
            payout(3, 1, Figure::Bingo, 200),
        ],
    )]);

    assert_eq!(
        highlights_of(&ledger, player(1)).best_card,
        Some((card(3), euros(200)))
    );
}

#[test]
fn players_with_the_same_winnings_share_a_position() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(1, 1), (2, 2), (3, 3)],
        vec![
            payout(1, 1, Figure::Line, 500),
            payout(2, 2, Figure::Bingo, 500),
        ],
    )]);

    assert_eq!(highlights_of(&ledger, player(1)).position, 1);
    assert_eq!(highlights_of(&ledger, player(2)).position, 1);
    assert_eq!(highlights_of(&ledger, player(3)).position, 3);
}

#[test]
fn a_player_who_won_nothing_has_no_prize_or_card() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(1, 1), (2, 2)],
        vec![payout(1, 1, Figure::Bingo, 180)],
    )]);

    let highlights = highlights_of(&ledger, player(2));

    assert_eq!(highlights.biggest_prize, None);
    assert_eq!(highlights.best_card, None);
    assert_eq!(highlights.position, 2);
}

#[test]
fn figure_leaders_break_ties_by_money() {
    let ledger = ledger(vec![
        record(
            1,
            100,
            &[(1, 1), (2, 2), (3, 3)],
            vec![
                payout(1, 1, Figure::Line, 100),
                payout(3, 3, Figure::Bingo, 300),
            ],
        ),
        record(
            2,
            100,
            &[(1, 1), (2, 2), (3, 3)],
            vec![
                payout(2, 2, Figure::Line, 300),
                payout(3, 3, Figure::Bingo, 300),
            ],
        ),
    ]);

    let leaders = ledger.figure_leaders();

    assert_eq!(
        leaders.line,
        Some(FigureLeader {
            player: player(2),
            count: 1
        })
    );
    assert_eq!(
        leaders.bingo,
        Some(FigureLeader {
            player: player(3),
            count: 2
        })
    );
}

#[test]
fn figure_leaders_with_the_same_money_go_to_the_first_player() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(5, 5), (2, 2)],
        vec![
            payout(5, 5, Figure::Line, 200),
            payout(2, 2, Figure::Line, 200),
        ],
    )]);

    assert_eq!(
        ledger.figure_leaders().line,
        Some(FigureLeader {
            player: player(2),
            count: 1
        })
    );
}

#[test]
fn nobody_leads_a_figure_nobody_won() {
    let ledger = ledger(vec![record(
        1,
        100,
        &[(1, 1)],
        vec![payout(1, 1, Figure::Bingo, 90)],
    )]);

    assert_eq!(ledger.figure_leaders().line, None);
}
