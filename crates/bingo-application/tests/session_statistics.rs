mod support;

use bingo_protocol::{Command, Figure, PROTOCOL_VERSION, StatsView};
use support::*;

fn stats(table: &Table) -> StatsView {
    table.view(&table.host.clone()).public.stats
}

fn two_games() -> Table {
    let mut table = Table::seeded(21);
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 3);
    table.quick_pick(alejandro, 2);
    for game in 0..2 {
        table.start_drawing();
        table.win(Figure::Line);
        table.win(Figure::Bingo);
        if game == 0 {
            table.host(Command::OpenNextGame);
        }
    }
    table
}

#[test]
fn a_new_session_has_empty_statistics() {
    let table = Table::seeded(20);
    let stats = stats(&table);

    assert_eq!(stats.games_played, 0);
    assert_eq!(stats.number_draws, vec![0; 90]);
    assert_eq!(stats.fastest_game, None);
    assert_eq!(stats.average_bingo_balls_tenths, None);
    assert_eq!(stats.line_leader, None);
}

#[test]
fn statistics_describe_the_finished_games() {
    let table = two_games();
    let stats = stats(&table);

    assert_eq!(stats.games_played, 2);
    assert_eq!(stats.number_draws.len(), 90);
    let fastest = stats.fastest_game.unwrap();
    let slowest = stats.slowest_game.unwrap();
    assert!(fastest.balls <= slowest.balls);
    assert_ne!(fastest.game, slowest.game);
    let average = stats.average_bingo_balls_tenths.unwrap();
    assert_eq!(average, (fastest.balls + slowest.balls) * 5);
    assert!(stats.average_line_balls_tenths.unwrap() <= average);
    assert_eq!(
        stats.number_draws.iter().sum::<u32>(),
        fastest.balls + slowest.balls
    );
    assert!(stats.line_leader.is_some_and(|leader| leader.count > 0));
    assert!(stats.bingo_leader.is_some());
}

#[test]
fn player_statistics_carry_their_highlights() {
    let table = two_games();
    let stats = stats(&table);

    let leader = &stats.player_ranking[0];
    assert_eq!(leader.position, 1);
    assert!(leader.biggest_prize_cents.unwrap() <= leader.total_won_cents);
    assert!(leader.best_card.unwrap().won_cents <= leader.total_won_cents);
    for entry in &stats.player_ranking {
        assert_eq!(
            entry.biggest_prize_cents.is_none(),
            entry.total_won_cents == 0
        );
        assert_eq!(entry.best_card.is_none(), entry.total_won_cents == 0);
    }
}

#[test]
fn a_correction_updates_the_statistics() {
    let mut table = Table::seeded(22);
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    table.start_drawing();
    table.win(Figure::Line);
    let winner = table.win(Figure::Bingo);
    assert!(stats(&table).line_leader.is_some());

    table.host(Command::CorrectWinners {
        line: vec![],
        bingo: vec![winner.value()],
    });

    let stats = stats(&table);
    assert_eq!(stats.line_leader, None);
    assert_eq!(stats.average_line_balls_tenths, None);
    assert_eq!(
        stats.player_ranking[0].best_card.unwrap().card,
        winner.value()
    );
}

#[test]
fn the_protocol_version_reflects_the_session_statistics() {
    assert_eq!(PROTOCOL_VERSION, 9);
}
