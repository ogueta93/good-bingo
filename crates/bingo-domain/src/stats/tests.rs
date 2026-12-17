use super::*;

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
    }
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
