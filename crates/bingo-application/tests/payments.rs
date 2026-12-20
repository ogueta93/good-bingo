mod support;

use bingo_application::Role;
use bingo_protocol::{
    Command, CreateSessionRequest, Currency, ErrorCode, Event, Figure, GamePhase, HostChange,
};
use support::*;

fn rounding_request() -> CreateSessionRequest {
    CreateSessionRequest {
        price_cents: 37,
        line_percentage: 20,
        bingo_percentage: 70,
        rounding: true,
        ..request()
    }
}

#[test]
fn drawing_needs_a_paid_player() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    let host = table.host.clone();

    let error = table.run(&host, Command::StartDrawing).unwrap_err();

    assert_eq!(error.code(), ErrorCode::NoPlayersPaid);
    assert_eq!(
        table.view(&host).public.game.phase,
        GamePhase::CardSelection
    );
}

#[test]
fn only_hosts_mark_payments() {
    let mut table = Table::new();
    let (diego_token, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    let error = table
        .run(
            &diego_token,
            Command::SetPaid {
                player: diego.value(),
                paid: true,
            },
        )
        .unwrap_err();
    assert_eq!(error, bingo_application::AppError::Forbidden);
}

#[test]
fn a_payment_reaches_everyone_and_the_player_is_told_by_the_host() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);

    let applied = table.host(Command::SetPaid {
        player: diego.value(),
        paid: true,
    });

    assert!(
        seen_by(&applied, Role::Display).contains(&Event::PlayerPaidChanged {
            player: diego.value(),
            paid: true,
        })
    );
    assert!(
        seen_by(&applied, Role::Player(diego)).contains(&Event::ChangedByHost {
            change: HostChange::Paid { paid: true },
        })
    );
    let summary = table.view(&table.host.clone()).public.players[0].clone();
    assert!(summary.paid);
}

#[test]
fn a_paid_player_cannot_change_cards() {
    let mut table = Table::new();
    let (diego_token, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    table.host(Command::SetPaid {
        player: diego.value(),
        paid: true,
    });

    let error = table
        .run(
            &diego_token,
            Command::QuickPick {
                player: None,
                count: 1,
            },
        )
        .unwrap_err();

    assert_eq!(error.code(), ErrorCode::PlayerPaid);
}

#[test]
fn unpaid_players_do_not_play() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 3);
    table.quick_pick(alejandro, 2);
    table.host(Command::SetPaid {
        player: diego.value(),
        paid: true,
    });

    table.host(Command::StartDrawing);

    let view = table.view(&table.host.clone());
    assert_eq!(view.public.game.prize_pool_cents, 300);
    assert_eq!(
        table.service.session().cards_of(alejandro).len(),
        2,
        "unpaid cards are kept"
    );
}

#[test]
fn the_host_sets_the_extra_pot_and_everyone_is_told() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);

    let applied = table.host(Command::SetExtraPot { amount_cents: 150 });

    assert_eq!(
        seen_by(&applied, Role::Display),
        vec![Event::ExtraPotChanged { amount_cents: 150 }]
    );
    assert_eq!(
        seen_by(&applied, Role::Player(diego)),
        vec![Event::ExtraPotChanged { amount_cents: 150 }]
    );
    assert_eq!(
        table.view(&table.host.clone()).public.game.extra_pot_cents,
        150
    );

    table.start_drawing();

    let game = table.view(&table.host.clone()).public.game;
    assert_eq!(game.prize_pool_cents, 350);
    assert_eq!(game.extra_pot_cents, 0);
}

#[test]
fn the_extra_pot_is_host_only_and_fixed_once_drawing_starts() {
    let mut table = Table::new();
    let (diego_token, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    let forbidden = table
        .run(&diego_token, Command::SetExtraPot { amount_cents: 10 })
        .unwrap_err();
    assert_eq!(forbidden, bingo_application::AppError::Forbidden);

    table.start_drawing();
    let host = table.host.clone();
    let closed = table
        .run(&host, Command::SetExtraPot { amount_cents: 10 })
        .unwrap_err();
    assert_eq!(closed.code(), ErrorCode::SelectionClosed);
}

#[test]
fn rounding_is_part_of_the_configuration() {
    let mut table = Table::with_request(&rounding_request(), 3);
    let config = table.view(&table.host.clone()).public.config;
    assert!(config.rounding);
    assert_eq!(config.currency, Currency::Eur);

    let applied = table.host(Command::ChangeConfiguration {
        price_cents: 100,
        line_percentage: 20,
        bingo_percentage: 70,
        currency: Currency::Gbp,
        rounding: false,
    });

    let changed = seen_by(&applied, Role::Display)
        .into_iter()
        .find_map(|event| match event {
            Event::ConfigurationChanged { config } => Some(config),
            _ => None,
        })
        .unwrap();
    assert!(!changed.rounding);
    assert_eq!(changed.currency, Currency::Gbp);
}

#[test]
fn rounded_leftovers_become_the_next_extra_pot() {
    let mut table = Table::with_request(&rounding_request(), 4);
    let (_, ana) = table.player("Ana");
    let (_, bea) = table.player("Bea");
    table.quick_pick(ana, 3);
    table.quick_pick(bea, 1);
    table.host(Command::SetExtraPot { amount_cents: 13 });
    table.start_drawing();
    table.win(Figure::Bingo);

    let settlement = table
        .view(&table.host.clone())
        .public
        .game
        .settlement
        .unwrap();
    assert_eq!(settlement.pool_cents, 161);
    let paid: u32 = settlement
        .payouts
        .iter()
        .map(|payout| payout.amount_cents)
        .sum();
    assert_eq!(
        paid + settlement.host_share_cents + settlement.carry_over_cents,
        161
    );
    assert!(settlement.carry_over_cents > 0);

    table.host(Command::OpenNextGame);

    let game = table.view(&table.host.clone()).public.game;
    assert_eq!(game.extra_pot_cents, settlement.carry_over_cents);
    assert!(
        table
            .view(&table.host.clone())
            .public
            .players
            .iter()
            .all(|player| !player.paid)
    );
}
