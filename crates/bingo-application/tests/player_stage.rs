mod support;

use bingo_application::{AppError, Role, SessionService, TokenHash};
use bingo_domain::SessionError;
use bingo_protocol::{Command, Event, Figure};
use support::*;

const HIDE: Command = Command::SetPlayerStage { visible: false };
const SHOW: Command = Command::SetPlayerStage { visible: true };

fn drawing_table() -> Table {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 2);
    table.quick_pick(alejandro, 2);
    table.start_drawing();
    table
}

fn visible_to(table: &Table, token: &TokenHash) -> bool {
    table.view(token).public.player_stage_visible
}

#[test]
fn it_starts_visible() {
    let mut table = Table::new();
    let (diego, _) = table.player("Diego");
    assert!(visible_to(&table, &table.host));
    assert!(visible_to(&table, &diego));
}

#[test]
fn every_device_hears_a_change_made_while_drawing() {
    let mut table = drawing_table();
    let applied = table.host(HIDE);
    let hidden = vec![Event::PlayerStageChanged { visible: false }];
    let player = *table.players.keys().next().unwrap();
    for role in [Role::Host, Role::Display, Role::Player(player)] {
        assert_eq!(seen_by(&applied, role), hidden);
    }
    assert!(!visible_to(&table, &table.host));

    let applied = table.host(SHOW);
    assert_eq!(
        events(&applied),
        vec![Event::PlayerStageChanged { visible: true }]
    );
}

#[test]
fn repeating_the_same_choice_announces_nothing() {
    let mut table = Table::new();
    assert!(events(&table.host(SHOW)).is_empty());
}

#[test]
fn whoever_joins_later_sees_the_choice() {
    let mut table = Table::new();
    table.host(HIDE);
    let (diego, _) = table.player("Diego");
    assert!(!visible_to(&table, &diego));
}

#[test]
fn only_hosts_can_change_it() {
    let mut table = Table::new();
    let (diego, _) = table.player("Diego");
    let display = table.display();
    for token in [diego, display] {
        assert!(matches!(table.run(&token, HIDE), Err(AppError::Forbidden)));
    }
    assert!(visible_to(&table, &table.host));
}

#[test]
fn it_cannot_change_once_the_session_is_closed() {
    let mut table = Table::new();
    table.host(Command::CloseSession);
    let host = table.host.clone();
    assert!(matches!(
        table.run(&host, HIDE),
        Err(AppError::Domain(SessionError::SessionClosed))
    ));
}

#[test]
fn it_stays_after_aborting_and_in_the_next_game() {
    let mut table = drawing_table();
    table.host(HIDE);
    table.host(Command::AbortGame);
    assert!(!visible_to(&table, &table.host));
    table.start_drawing();
    table.win(Figure::Bingo);
    table.host(Command::OpenNextGame);
    assert!(!visible_to(&table, &table.host));
}

#[test]
fn a_restart_keeps_the_choice() {
    let mut table = drawing_table();
    table.host(HIDE);
    let replayed = SessionService::replay(&table.records).unwrap();
    assert!(
        !replayed
            .view_for(&table.host)
            .unwrap()
            .public
            .player_stage_visible
    );
}

#[test]
fn journals_without_the_command_are_restored_visible() {
    let table = drawing_table();
    let replayed = SessionService::replay(&table.records).unwrap();
    assert!(
        replayed
            .view_for(&table.host)
            .unwrap()
            .public
            .player_stage_visible
    );
}
