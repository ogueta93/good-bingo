use super::*;
use crate::prizes::Payout;
use crate::test_support::SeededRandom;
use crate::values::GameNumber;
use AwardFigure::{Amount, Balls, Count, TimesTenths};
use AwardKind::*;

const PRICE: u64 = 100;
const TWO_PLAYERS: &[(u32, u32)] = &[(1, 1), (2, 2)];

fn player(id: u32) -> PlayerId {
    PlayerId::new(id)
}

fn card(id: u32) -> CardId {
    CardId::new(id)
}

fn euros(cents: u64) -> Money {
    Money::from_cents(cents)
}

fn payout(card_id: u32, player_id: u32, figure: Figure, cents: u64) -> Payout {
    Payout {
        card: card(card_id),
        player: player(player_id),
        figure,
        amount: euros(cents),
    }
}

fn line(card_id: u32, player_id: u32, cents: u64) -> Payout {
    payout(card_id, player_id, Figure::Line, cents)
}

fn bingo(card_id: u32, player_id: u32, cents: u64) -> Payout {
    payout(card_id, player_id, Figure::Bingo, cents)
}

fn game(number: u32, cards: &[(u32, u32)], payouts: Vec<Payout>) -> GameRecord {
    let mut game_number = GameNumber::FIRST;
    for _ in 1..number {
        game_number = game_number.next();
    }
    GameRecord {
        number: game_number,
        card_price: euros(PRICE),
        prize_pool: euros(PRICE * cards.len() as u64),
        draw_history: Vec::new(),
        cards: cards.iter().map(|&(c, p)| (card(c), player(p))).collect(),
        payouts,
        host_share: Money::ZERO,
        line_balls: None,
        bingo_balls: None,
        conduct: BTreeMap::new(),
        resting: BTreeSet::new(),
    }
}

fn priced(mut record: GameRecord, cents: u64) -> GameRecord {
    record.card_price = euros(cents);
    record
}

fn timed(mut record: GameRecord, balls: u32) -> GameRecord {
    record.bingo_balls = Some(balls);
    record
}

fn behaved(mut record: GameRecord, player_id: u32, conduct: Conduct) -> GameRecord {
    record.conduct.insert(player(player_id), conduct);
    record
}

fn rested(mut record: GameRecord, players: &[u32]) -> GameRecord {
    record.resting = players.iter().map(|&id| player(id)).collect();
    record
}

fn ledger_of(records: Vec<GameRecord>) -> SessionLedger {
    let mut ledger = SessionLedger::default();
    for record in records {
        ledger.append(record);
    }
    ledger
}

fn find(ledger: &SessionLedger, kind: AwardKind) -> Option<Award> {
    ledger.awards().into_iter().find(|award| award.kind == kind)
}

fn assert_award(ledger: &SessionLedger, kind: AwardKind, winners: &[u32], figure: AwardFigure) {
    let award = find(ledger, kind).unwrap_or_else(|| panic!("{kind:?} has no winner"));
    let expected: Vec<PlayerId> = winners.iter().map(|&id| player(id)).collect();
    assert_eq!(award.winners, expected, "{kind:?} winners");
    assert_eq!(award.figure, figure, "{kind:?} figure");
}

fn assert_no_award(ledger: &SessionLedger, kind: AwardKind) {
    assert_eq!(find(ledger, kind), None, "{kind:?} should have no winner");
}

#[test]
fn an_empty_session_has_no_awards_and_no_gala() {
    let ledger = SessionLedger::default();
    assert!(ledger.awards().is_empty());
    assert_eq!(ledger.gala(&mut SeededRandom::new(1)), None);
}

#[test]
fn most_lines_and_most_bingos_win() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![line(1, 1, 30), bingo(2, 2, 70)]),
        game(2, TWO_PLAYERS, vec![line(1, 1, 30), bingo(1, 1, 70)]),
        game(3, TWO_PLAYERS, vec![line(1, 1, 30), bingo(2, 2, 70)]),
        game(4, TWO_PLAYERS, vec![line(2, 2, 30), bingo(2, 2, 70)]),
    ]);
    assert_award(&ledger, PencilSharpener, &[1], Count(3));
    assert_award(&ledger, CardRoyalty, &[2], Count(3));
}

#[test]
fn tied_lines_and_bingos_are_shared() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![line(1, 1, 30), bingo(2, 2, 70)]),
        game(2, TWO_PLAYERS, vec![line(2, 2, 30), bingo(1, 1, 70)]),
    ]);
    assert_award(&ledger, PencilSharpener, &[1, 2], Count(1));
    assert_award(&ledger, CardRoyalty, &[1, 2], Count(1));
}

#[test]
fn no_prize_means_no_line_bingo_or_pot_award() {
    let ledger = ledger_of(vec![game(1, TWO_PLAYERS, vec![])]);
    assert_no_award(&ledger, PencilSharpener);
    assert_no_award(&ledger, CardRoyalty);
    assert_no_award(&ledger, PotHunter);
    assert_no_award(&ledger, SharingIsCaring);
}

#[test]
fn patron_and_gambler_follow_spending_and_cards() {
    let ledger = ledger_of(vec![
        game(1, &[(1, 1), (2, 1), (3, 1), (4, 2)], vec![]),
        priced(game(2, &[(4, 2)], vec![]), 300),
    ]);
    assert_award(&ledger, Patron, &[2], Amount(euros(400)));
    assert_award(&ledger, Gambler, &[1], Count(3));
}

#[test]
fn patron_and_gambler_need_two_players() {
    let ledger = ledger_of(vec![game(1, &[(1, 1), (2, 1)], vec![])]);
    assert_no_award(&ledger, Patron);
    assert_no_award(&ledger, Gambler);
}

#[test]
fn patron_and_gambler_are_shared_on_a_tie() {
    let ledger = ledger_of(vec![game(1, TWO_PLAYERS, vec![])]);
    assert_award(&ledger, Patron, &[1, 2], Amount(euros(100)));
    assert_award(&ledger, Gambler, &[1, 2], Count(1));
}

#[test]
fn charity_goes_to_the_biggest_loss() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 1), (3, 2), (4, 3)],
        vec![bingo(3, 2, 300)],
    )]);
    assert_award(&ledger, Charity, &[1], Amount(euros(200)));
}

#[test]
fn charity_needs_a_negative_balance() {
    let ledger = ledger_of(vec![game(
        1,
        TWO_PLAYERS,
        vec![line(1, 1, 100), bingo(2, 2, 100)],
    )]);
    assert_no_award(&ledger, Charity);
}

#[test]
fn charity_is_shared_on_a_tie() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 2), (3, 3)],
        vec![bingo(3, 3, 300)],
    )]);
    assert_award(&ledger, Charity, &[1, 2], Amount(euros(100)));
}

#[test]
fn octopus_counts_the_most_cards_in_a_single_game() {
    let ledger = ledger_of(vec![
        game(1, &[(1, 1), (2, 1), (3, 2)], vec![]),
        game(2, &[(1, 1), (2, 1), (3, 2), (4, 2), (5, 2)], vec![]),
        game(3, &[(1, 1), (2, 1)], vec![]),
    ]);
    assert_award(&ledger, Octopus, &[2], Count(3));
}

#[test]
fn octopus_needs_two_cards_in_a_game() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![]),
        game(2, TWO_PLAYERS, vec![]),
    ]);
    assert_no_award(&ledger, Octopus);
}

#[test]
fn octopus_is_shared_on_a_tie() {
    let ledger = ledger_of(vec![game(1, &[(1, 1), (2, 1), (3, 2), (4, 2)], vec![])]);
    assert_award(&ledger, Octopus, &[1, 2], Count(2));
}

#[test]
fn sniper_has_the_best_return() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 2), (3, 2)],
        vec![line(1, 1, 250), bingo(2, 2, 300)],
    )]);
    assert_award(&ledger, Sniper, &[1], TimesTenths(25));
}

#[test]
fn sniper_return_is_rounded_to_tenths() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 1), (3, 1), (4, 2)],
        vec![bingo(1, 1, 1_000)],
    )]);
    assert_award(&ledger, Sniper, &[1], TimesTenths(33));
}

#[test]
fn sniper_must_win_more_than_spent() {
    let ledger = ledger_of(vec![game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)])]);
    assert_no_award(&ledger, Sniper);
}

#[test]
fn sniper_is_shared_on_the_same_return() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 2), (3, 2), (4, 3)],
        vec![line(1, 1, 200), bingo(2, 2, 400)],
    )]);
    assert_award(&ledger, Sniper, &[1, 2], TimesTenths(20));
}

#[test]
fn loyal_jinx_played_every_game_and_won_nothing() {
    let ledger = ledger_of(vec![
        game(1, &[(1, 1), (2, 2), (3, 3)], vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_award(&ledger, LoyalJinx, &[1], Count(2));
}

#[test]
fn loyal_jinx_needs_two_games() {
    let ledger = ledger_of(vec![game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)])]);
    assert_no_award(&ledger, LoyalJinx);
}

#[test]
fn loyal_jinx_is_shared() {
    let game_cards = &[(1, 1), (2, 2), (3, 3)];
    let ledger = ledger_of(vec![
        game(1, game_cards, vec![bingo(2, 2, 100)]),
        game(2, game_cards, vec![bingo(2, 2, 100)]),
    ]);
    assert_award(&ledger, LoyalJinx, &[1, 3], Count(2));
}

#[test]
fn speedy_and_patience_go_to_the_fastest_and_slowest_bingos() {
    let ledger = ledger_of(vec![
        timed(game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)]), 40),
        timed(game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]), 50),
    ]);
    assert_award(&ledger, Speedy, &[1], Balls(40));
    assert_award(&ledger, Patience, &[2], Balls(50));
}

#[test]
fn speedy_and_patience_need_two_games() {
    let ledger = ledger_of(vec![timed(
        game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        40,
    )]);
    assert_no_award(&ledger, Speedy);
    assert_no_award(&ledger, Patience);
}

#[test]
fn patience_needs_a_slowest_game_other_than_the_fastest() {
    let ledger = ledger_of(vec![
        timed(game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)]), 45),
        timed(game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]), 45),
    ]);
    assert_award(&ledger, Speedy, &[1], Balls(45));
    assert_no_award(&ledger, Patience);
}

#[test]
fn shared_bingos_share_speedy_and_patience() {
    let ledger = ledger_of(vec![
        timed(
            game(1, TWO_PLAYERS, vec![bingo(1, 1, 50), bingo(2, 2, 50)]),
            40,
        ),
        timed(
            game(2, TWO_PLAYERS, vec![bingo(1, 1, 50), bingo(2, 2, 50)]),
            60,
        ),
    ]);
    assert_award(&ledger, Speedy, &[1, 2], Balls(40));
    assert_award(&ledger, Patience, &[1, 2], Balls(60));
}

#[test]
fn official_jinx_needs_three_games_in_a_row_without_a_prize() {
    let two = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_no_award(&two, OfficialJinx);

    let three = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_award(&three, OfficialJinx, &[1], Count(3));
}

#[test]
fn a_prize_breaks_the_jinx_run() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        game(4, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(5, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_no_award(&ledger, OfficialJinx);
}

#[test]
fn a_game_sat_out_does_not_break_a_run() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, &[(3, 3)], vec![bingo(3, 3, 100)]),
        game(4, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_award(&ledger, OfficialJinx, &[1], Count(3));
    assert_award(&ledger, HotStreak, &[2], Count(3));
}

#[test]
fn official_jinx_is_shared() {
    let game_cards = &[(1, 1), (2, 2), (3, 3)];
    let ledger = ledger_of(vec![
        game(1, game_cards, vec![bingo(2, 2, 100)]),
        game(2, game_cards, vec![bingo(2, 2, 100)]),
        game(3, game_cards, vec![bingo(2, 2, 100)]),
    ]);
    assert_award(&ledger, OfficialJinx, &[1, 3], Count(3));
}

#[test]
fn hot_streak_needs_two_prized_games_in_a_row() {
    let alternating = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
    ]);
    assert_no_award(&alternating, HotStreak);

    let streak = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        game(4, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
        game(5, TWO_PLAYERS, vec![bingo(1, 1, 100)]),
    ]);
    assert_award(&streak, HotStreak, &[1], Count(3));
}

#[test]
fn hot_streak_is_shared() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![line(1, 1, 30), bingo(2, 2, 70)]),
        game(2, TWO_PLAYERS, vec![line(2, 2, 30), bingo(1, 1, 70)]),
    ]);
    assert_award(&ledger, HotStreak, &[1, 2], Count(2));
}

#[test]
fn sharing_is_caring_counts_prizes_shared_with_others() {
    let ledger = ledger_of(vec![
        game(
            1,
            &[(1, 1), (2, 2), (3, 3)],
            vec![line(1, 1, 15), line(2, 2, 15), bingo(3, 3, 70)],
        ),
        game(
            2,
            &[(1, 1), (2, 2), (3, 3)],
            vec![line(2, 2, 30), bingo(1, 1, 35), bingo(3, 3, 35)],
        ),
    ]);
    assert_award(&ledger, SharingIsCaring, &[1], Count(2));
}

#[test]
fn two_winning_cards_of_the_same_player_are_not_shared() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 1), (3, 2)],
        vec![line(1, 1, 15), line(2, 1, 15), bingo(3, 2, 70)],
    )]);
    assert_no_award(&ledger, SharingIsCaring);
}

#[test]
fn a_shared_prize_shares_sharing_is_caring() {
    let ledger = ledger_of(vec![game(
        1,
        TWO_PLAYERS,
        vec![line(1, 1, 15), line(2, 2, 15), bingo(1, 1, 70)],
    )]);
    assert_award(&ledger, SharingIsCaring, &[1, 2], Count(1));
}

#[test]
fn scrooge_played_every_game_with_one_card() {
    let ledger = ledger_of(vec![
        game(1, &[(1, 1), (2, 2), (3, 2), (4, 3)], vec![]),
        game(2, &[(1, 1), (2, 2), (4, 3)], vec![]),
        game(3, &[(1, 1), (2, 2)], vec![]),
    ]);
    assert_award(&ledger, Scrooge, &[1], Count(3));
}

#[test]
fn scrooge_needs_someone_with_more_cards() {
    let ledger = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![]),
        game(2, TWO_PLAYERS, vec![]),
    ]);
    assert_no_award(&ledger, Scrooge);
}

#[test]
fn scrooge_needs_two_games_played() {
    let ledger = ledger_of(vec![game(1, &[(1, 1), (2, 2), (3, 2)], vec![])]);
    assert_no_award(&ledger, Scrooge);
}

#[test]
fn scrooge_is_shared() {
    let ledger = ledger_of(vec![
        game(1, &[(1, 1), (2, 2), (3, 2), (4, 3)], vec![]),
        game(2, &[(1, 1), (2, 2), (4, 3)], vec![]),
    ]);
    assert_award(&ledger, Scrooge, &[1, 3], Count(2));
}

#[test]
fn pot_hunter_takes_the_biggest_single_prize() {
    let ledger = ledger_of(vec![
        game(
            1,
            &[(1, 1), (2, 1), (3, 2)],
            vec![line(1, 1, 100), line(2, 1, 100), bingo(3, 2, 150)],
        ),
        game(2, &[(1, 1), (3, 2)], vec![line(1, 1, 50), bingo(1, 1, 180)]),
    ]);
    assert_award(&ledger, PotHunter, &[1], Amount(euros(200)));
}

#[test]
fn pot_hunter_is_shared() {
    let ledger = ledger_of(vec![game(
        1,
        TWO_PLAYERS,
        vec![line(1, 1, 300), bingo(2, 2, 300)],
    )]);
    assert_award(&ledger, PotHunter, &[1, 2], Amount(euros(300)));
}

#[test]
fn cursed_card_is_shown_with_its_most_frequent_holder() {
    let ledger = ledger_of(vec![
        game(1, &[(5, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(2, &[(5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
        game(3, &[(5, 1), (2, 2)], vec![bingo(2, 2, 100)]),
    ]);
    let award = find(&ledger, CursedCard).unwrap();
    assert_eq!(award.winners, vec![player(1)]);
    assert_eq!(award.figure, Count(3));
    assert_eq!(award.card, Some(card(5)));
}

#[test]
fn cursed_card_needs_three_games_without_a_prize() {
    let two_games = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_no_award(&two_games, CursedCard);

    let once_lucky = ledger_of(vec![
        game(1, TWO_PLAYERS, vec![line(1, 1, 30), bingo(2, 2, 70)]),
        game(2, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
        game(3, TWO_PLAYERS, vec![bingo(2, 2, 100)]),
    ]);
    assert_no_award(&once_lucky, CursedCard);
}

#[test]
fn cursed_card_prefers_the_most_played_then_the_lowest_card() {
    let most_played = ledger_of(vec![
        game(1, &[(4, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(2, &[(4, 1), (5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
        game(3, &[(4, 1), (5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
        game(4, &[(5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
        game(5, &[(5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
    ]);
    let award = find(&most_played, CursedCard).unwrap();
    assert_eq!(award.card, Some(card(5)));
    assert_eq!(award.winners, vec![player(3)]);
    assert_eq!(award.figure, Count(4));

    let tied = ledger_of(vec![
        game(1, &[(5, 3), (4, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(2, &[(5, 3), (4, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(3, &[(5, 3), (4, 1), (2, 2)], vec![bingo(2, 2, 100)]),
    ]);
    let award = find(&tied, CursedCard).unwrap();
    assert_eq!(award.card, Some(card(4)));
    assert_eq!(award.winners, vec![player(1)]);
}

#[test]
fn cursed_card_holders_tie() {
    let ledger = ledger_of(vec![
        game(1, &[(5, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(2, &[(5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
        game(3, &[(5, 1), (2, 2)], vec![bingo(2, 2, 100)]),
        game(4, &[(5, 3), (2, 2)], vec![bingo(2, 2, 100)]),
    ]);
    let award = find(&ledger, CursedCard).unwrap();
    assert_eq!(award.winners, vec![player(1), player(3)]);
    assert_eq!(award.figure, Count(4));
}

type ConductFact = fn(&mut Conduct) -> &mut u32;

const CONDUCT_AWARDS: [(AwardKind, ConductFact, u32); 5] = [
    (Pinocchio, |c| &mut c.wrong_claims, 1),
    (Myopic, |c| &mut c.corrected_numbers, 1),
    (Siesta, |c| &mut c.late_claims, 1),
    (Indecisive, |c| &mut c.released_cards, 2),
    (NervousFinger, |c| &mut c.unmarked_numbers, 3),
];

fn conduct_with(fact: ConductFact, value: u32) -> Conduct {
    let mut conduct = Conduct::default();
    *fact(&mut conduct) = value;
    conduct
}

#[test]
fn conduct_awards_respect_their_thresholds() {
    for (kind, fact, minimum) in CONDUCT_AWARDS {
        let below = ledger_of(vec![behaved(
            game(1, TWO_PLAYERS, vec![]),
            1,
            conduct_with(fact, minimum - 1),
        )]);
        assert_no_award(&below, kind);

        let reached = ledger_of(vec![behaved(
            game(1, TWO_PLAYERS, vec![]),
            1,
            conduct_with(fact, minimum),
        )]);
        assert_award(&reached, kind, &[1], Count(minimum));
    }
}

#[test]
fn conduct_awards_add_up_games_and_are_shared_on_a_tie() {
    for (kind, fact, minimum) in CONDUCT_AWARDS {
        let first = behaved(
            behaved(game(1, TWO_PLAYERS, vec![]), 1, conduct_with(fact, minimum)),
            2,
            conduct_with(fact, 1),
        );
        let second = behaved(
            game(2, TWO_PLAYERS, vec![]),
            2,
            conduct_with(fact, minimum - 1),
        );
        let ledger = ledger_of(vec![first, second]);
        assert_award(&ledger, kind, &[1, 2], Count(minimum));
    }
}

#[test]
fn coffee_break_goes_to_the_most_games_rested() {
    let ledger = ledger_of(vec![
        rested(game(1, TWO_PLAYERS, vec![]), &[3, 4]),
        rested(game(2, TWO_PLAYERS, vec![]), &[3]),
    ]);
    assert_award(&ledger, CoffeeBreak, &[3], Count(2));
}

#[test]
fn coffee_break_needs_someone_resting() {
    let ledger = ledger_of(vec![game(1, TWO_PLAYERS, vec![])]);
    assert_no_award(&ledger, CoffeeBreak);
}

#[test]
fn coffee_break_is_shared() {
    let ledger = ledger_of(vec![rested(game(1, TWO_PLAYERS, vec![]), &[3, 4])]);
    assert_award(&ledger, CoffeeBreak, &[3, 4], Count(1));
}

fn eventful_session() -> SessionLedger {
    let game_cards = &[(1, 1), (2, 1), (3, 2), (4, 3)];
    ledger_of(vec![
        rested(
            behaved(
                timed(
                    game(1, game_cards, vec![line(1, 1, 100), bingo(3, 2, 300)]),
                    40,
                ),
                3,
                conduct_with(|c| &mut c.wrong_claims, 1),
            ),
            &[4],
        ),
        timed(
            game(2, game_cards, vec![line(3, 2, 100), bingo(3, 2, 300)]),
            50,
        ),
        timed(
            game(
                3,
                game_cards,
                vec![line(1, 1, 50), line(3, 2, 50), bingo(1, 1, 300)],
            ),
            60,
        ),
    ])
}

fn kinds(awards: &[Award]) -> Vec<AwardKind> {
    awards.iter().map(|award| award.kind).collect()
}

#[test]
fn the_gala_draws_eight_of_the_awards_with_a_winner() {
    let ledger = eventful_session();
    let awards = ledger.awards();
    assert!(awards.len() > GALA_AWARDS);

    let gala = ledger.gala(&mut SeededRandom::new(3)).unwrap();

    assert_eq!(gala.awards.len(), GALA_AWARDS);
    let drawn: BTreeSet<AwardKind> = kinds(&gala.awards).into_iter().collect();
    assert_eq!(drawn.len(), GALA_AWARDS);
    assert!(gala.awards.iter().all(|award| awards.contains(award)));
}

#[test]
fn the_gala_draw_depends_only_on_the_random_source() {
    let ledger = eventful_session();
    let draw = |seed| kinds(&ledger.gala(&mut SeededRandom::new(seed)).unwrap().awards);

    assert_eq!(draw(5), draw(5));
    let different: BTreeSet<Vec<AwardKind>> = (0..10).map(draw).collect();
    assert!(different.len() > 1);
}

#[test]
fn the_gala_has_every_award_when_fewer_than_eight_have_a_winner() {
    let ledger = ledger_of(vec![game(
        1,
        TWO_PLAYERS,
        vec![line(1, 1, 50), bingo(1, 1, 150)],
    )]);
    let awards = ledger.awards();
    assert!(awards.len() < GALA_AWARDS);

    let gala = ledger.gala(&mut SeededRandom::new(1)).unwrap();

    let mut drawn = kinds(&gala.awards);
    drawn.sort();
    let mut expected = kinds(&awards);
    expected.sort();
    assert_eq!(drawn, expected);
    assert!(!drawn.contains(&Pinocchio));
}

#[test]
fn the_podium_has_the_top_three_by_amount_won() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 2), (3, 3), (4, 4), (5, 5)],
        vec![
            line(4, 4, 100),
            line(3, 3, 300),
            line(2, 2, 300),
            bingo(1, 1, 500),
        ],
    )]);
    let gala = ledger.gala(&mut SeededRandom::new(1)).unwrap();
    assert_eq!(
        gala.podium,
        vec![
            PodiumPlace {
                player: player(1),
                won: euros(500)
            },
            PodiumPlace {
                player: player(2),
                won: euros(300)
            },
            PodiumPlace {
                player: player(3),
                won: euros(300)
            },
        ]
    );
}

#[test]
fn the_podium_leaves_out_players_who_won_nothing() {
    let ledger = ledger_of(vec![game(
        1,
        &[(1, 1), (2, 2), (3, 3)],
        vec![line(2, 2, 30), bingo(1, 1, 70)],
    )]);
    let gala = ledger.gala(&mut SeededRandom::new(1)).unwrap();
    let podium: Vec<PlayerId> = gala.podium.iter().map(|place| place.player).collect();
    assert_eq!(podium, vec![player(1), player(2)]);
}
