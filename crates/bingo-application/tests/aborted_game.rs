mod support;

use bingo_application::{AppError, Role};
use bingo_protocol::{Command, ErrorCode, Event, Figure, GamePhase, PROTOCOL_VERSION};
use support::*;

struct Game {
    table: Table,
    diego: bingo_application::TokenHash,
    diego_id: bingo_domain::PlayerId,
    display: bingo_application::TokenHash,
}

fn game_in_play() -> Game {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    let display = table.display();
    table.quick_pick(diego_id, 2);
    table.host(Command::SetExtraPot { amount_cents: 150 });
    table.start_drawing();
    table.host(Command::DrawBall);
    Game {
        table,
        diego,
        diego_id,
        display,
    }
}

#[test]
fn the_protocol_version_reflects_the_aborted_game() {
    assert_eq!(PROTOCOL_VERSION, 8);
}

#[test]
fn only_the_host_can_abort_a_game() {
    let mut game = game_in_play();

    for token in [game.diego.clone(), game.display.clone()] {
        let error = game.table.run(&token, Command::AbortGame).unwrap_err();
        assert_eq!(error, AppError::Forbidden);
    }
}

#[test]
fn a_game_in_card_selection_cannot_be_aborted() {
    let mut table = Table::new();
    let host = table.host.clone();

    let error = table.run(&host, Command::AbortGame).unwrap_err();

    assert_eq!(error.code(), ErrorCode::InvalidSessionState);
}

#[test]
fn every_role_hears_of_the_aborted_game_and_gets_a_fresh_view() {
    let mut game = game_in_play();

    let applied = game.table.host(Command::AbortGame);

    assert!(applied.resync);
    for role in [Role::Host, Role::Player(game.diego_id), Role::Display] {
        assert_eq!(seen_by(&applied, role), vec![Event::GameAborted { game: 1 }]);
    }
}

#[test]
fn the_aborted_game_restarts_with_cards_payments_and_extra_pot() {
    let mut game = game_in_play();
    game.table.win(Figure::Line);

    game.table.host(Command::AbortGame);

    let view = game.table.view(&game.diego);
    assert_eq!(view.public.game.number, 1);
    assert_eq!(view.public.game.phase, GamePhase::CardSelection);
    assert!(view.public.game.drawn.is_empty());
    assert!(view.public.game.claims.is_empty());
    assert!(view.public.game.line_open);
    assert_eq!(view.public.game.extra_pot_cents, 150);
    assert_eq!(view.own_cards.len(), 2);
    let diego = &view.public.players[0];
    assert_eq!(diego.cards, 2);
    assert!(diego.paid);
}
