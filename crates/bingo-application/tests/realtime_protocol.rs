mod support;

use bingo_application::{AppError, Audience, ProbabilityResult, Role};
use bingo_domain::{PlayerId, WinProbabilityEstimator};
use bingo_protocol::{
    Command, Currency, ErrorCode, Event, Figure, GamePhase, HostChange, JoinRole,
    PlayerProbability, ProbabilitiesView,
};
use support::*;

fn host_commands() -> Vec<Command> {
    vec![
        Command::ChangeConfiguration {
            price_cents: 200,
            line_percentage: 20,
            bingo_percentage: 70,
            currency: Currency::Usd,
            rounding: true,
        },
        Command::SetExtraPot { amount_cents: 150 },
        Command::SetPaid {
            player: 1,
            paid: true,
        },
        Command::AddSeries { count: 1 },
        Command::RegisterPhysicalCard {
            player: 1,
            layout: physical_layout(),
        },
        Command::ReleasePaperCard { card: 1 },
        Command::StartDrawing,
        Command::DrawBall,
        Command::SetAutoDraw {
            interval_seconds: Some(5),
        },
        Command::Pause,
        Command::Resume,
        Command::Resolve {
            figure: Figure::Line,
            claims: vec![1],
        },
        Command::AbortGame,
        Command::OpenNextGame,
        Command::CloseSession,
        Command::CloseSessionWithGala,
        Command::RegenerateHostCode,
    ]
}

fn player_commands() -> Vec<Command> {
    vec![
        Command::ReserveCard { card: 1 },
        Command::QuickPick {
            player: None,
            count: 1,
        },
        Command::ReleaseCard { card: 1 },
        Command::Mark { card: 1, number: 1 },
        Command::Unmark { card: 1, number: 1 },
    ]
}

struct Game {
    table: Table,
    diego: (bingo_application::TokenHash, PlayerId),
    alejandro: (bingo_application::TokenHash, PlayerId),
    display: bingo_application::TokenHash,
}

fn game() -> Game {
    let mut table = Table::new();
    let diego = table.player("Diego");
    let alejandro = table.player("Alejandro");
    let display = table.display();
    table.quick_pick(diego.1, 3);
    table.quick_pick(alejandro.1, 2);
    Game {
        table,
        diego,
        alejandro,
        display,
    }
}

#[test]
fn players_and_displays_cannot_send_host_commands() {
    let mut game = game();
    let length = game.table.service.journal_length();
    for command in host_commands() {
        for token in [game.diego.0.clone(), game.display.clone()] {
            let error = game.table.run(&token, command.clone()).unwrap_err();
            assert_eq!(error, AppError::Forbidden, "{command:?}");
        }
    }
    assert_eq!(game.table.service.journal_length(), length);
}

#[test]
fn hosts_and_displays_cannot_send_player_commands() {
    let mut game = game();
    for command in player_commands() {
        let host_may_send = matches!(command, Command::ReleaseCard { .. });
        let mut tokens = vec![game.display.clone()];
        if !host_may_send {
            tokens.push(game.table.host.clone());
        }
        for token in tokens {
            let error = game.table.run(&token, command.clone()).unwrap_err();
            assert_eq!(error, AppError::Forbidden, "{command:?}");
        }
    }
}

#[test]
fn the_host_releases_any_held_card_and_tells_its_holder() {
    let mut game = game();
    let (_, diego) = game.diego.clone();
    let card = game.table.service.session().cards_of(diego)[0];

    let applied = game.table.host(Command::ReleaseCard { card: card.value() });

    assert!(!game.table.service.session().cards_of(diego).contains(&card));
    assert!(
        game.table
            .service
            .session()
            .available_cards()
            .contains(&card)
    );
    assert_eq!(
        seen_by(&applied, Role::Player(diego))
            .into_iter()
            .filter(|event| matches!(event, Event::ChangedByHost { .. }))
            .collect::<Vec<_>>(),
        vec![Event::ChangedByHost {
            change: HostChange::CardsReleased {
                cards: vec![card.value()],
            },
        }]
    );
    assert!(
        !seen_by(&applied, Role::Player(game.alejandro.1))
            .iter()
            .any(|event| matches!(event, Event::ChangedByHost { .. }))
    );
}

#[test]
fn the_host_quick_picks_for_a_player() {
    let mut game = game();
    let alejandro = game.alejandro.1;

    let applied = game.table.host(Command::QuickPick {
        player: Some(alejandro.value()),
        count: 2,
    });

    assert_eq!(game.table.service.session().cards_of(alejandro).len(), 4);
    assert!(
        seen_by(&applied, Role::Player(alejandro))
            .iter()
            .any(|event| matches!(
                event,
                Event::ChangedByHost {
                    change: HostChange::CardsAdded { cards }
                } if cards.len() == 2
            ))
    );
}

#[test]
fn players_changing_their_own_cards_are_not_told_by_the_host() {
    let mut game = game();
    let token = game.diego.0.clone();
    let applied = game
        .table
        .run(
            &token,
            Command::QuickPick {
                player: None,
                count: 1,
            },
        )
        .unwrap();
    assert!(
        !events(&applied)
            .iter()
            .any(|event| matches!(event, Event::ChangedByHost { .. }))
    );
}

#[test]
fn a_player_drawing_a_ball_changes_nothing() {
    let mut game = game();
    game.table.start_drawing();
    let before = game.table.service.public_view(Role::Host);
    let error = game
        .table
        .run(&game.diego.0.clone(), Command::DrawBall)
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::Forbidden);
    assert_eq!(game.table.service.public_view(Role::Host), before);
}

#[test]
fn a_host_registers_a_physical_card_for_a_player() {
    let mut game = game();
    let applied = game.table.host(Command::RegisterPhysicalCard {
        player: game.diego.1.value(),
        layout: physical_layout(),
    });
    let own = game.table.view(&game.diego.0).own_cards;
    let physical = own
        .iter()
        .find(|card| card.on_paper)
        .expect("physical card added");
    assert_eq!(physical.layout, physical_layout());
    assert!(
        seen_by(&applied, Role::Player(game.diego.1))
            .iter()
            .any(|event| matches!(event, Event::OwnCardAdded { .. }))
    );
    assert!(
        seen_by(&applied, Role::Player(game.alejandro.1))
            .iter()
            .all(|event| !matches!(event, Event::OwnCardAdded { .. }))
    );
}

#[test]
fn a_malformed_physical_layout_is_rejected() {
    let mut game = game();
    let error = game
        .table
        .run(
            &game.table.host.clone(),
            Command::RegisterPhysicalCard {
                player: game.diego.1.value(),
                layout: vec![vec![Some(1)]],
            },
        )
        .unwrap_err();
    assert_eq!(error, AppError::InvalidLayout);
}

#[test]
fn the_host_releases_only_physical_cards() {
    let mut game = game();
    let pool_card = game.table.view(&game.diego.0).own_cards[0].id;
    let error = game
        .table
        .run(
            &game.table.host.clone(),
            Command::ReleasePaperCard { card: pool_card },
        )
        .unwrap_err();
    assert_eq!(error, AppError::Forbidden);
}

#[test]
fn reserving_a_card_held_by_another_player_is_rejected() {
    let mut game = game();
    let taken = game.table.view(&game.diego.0).own_cards[0].id;
    let length = game.table.service.journal_length();
    let error = game
        .table
        .run(
            &game.alejandro.0.clone(),
            Command::ReserveCard { card: taken },
        )
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::CardUnavailable);
    assert_eq!(game.table.service.journal_length(), length);
}

#[test]
fn every_role_sees_the_public_view() {
    let mut game = game();
    game.table.start_drawing();
    for _ in 0..5 {
        game.table.host(Command::DrawBall);
    }
    let host_public = game.table.view(&game.table.host).public;
    for token in [&game.diego.0, &game.alejandro.0, &game.display] {
        assert_eq!(game.table.view(token).public, host_public);
    }
    assert_eq!(host_public.game.drawn.len(), 5);
    assert_eq!(host_public.game.phase, GamePhase::Drawing);
    let nicknames: Vec<_> = host_public
        .players
        .iter()
        .map(|p| p.nickname.as_str())
        .collect();
    assert_eq!(nicknames, vec!["Diego", "Alejandro"]);
    assert_eq!(host_public.players[0].cards, 3);
}

#[test]
fn available_cards_are_listed_only_during_card_selection() {
    let mut game = game();
    let available = game.table.view(&game.display).public.available_cards;
    assert_eq!(available.len(), 12 - 5);
    assert!(available.iter().all(|card| card.layout.len() == 3));
    game.table.start_drawing();
    assert!(
        game.table
            .view(&game.display)
            .public
            .available_cards
            .is_empty()
    );
}

#[test]
fn players_only_see_their_own_cards() {
    let game = game();
    let diego_view = game.table.view(&game.diego.0);
    let alejandro_view = game.table.view(&game.alejandro.0);
    let diego_cards: Vec<u32> = diego_view.own_cards.iter().map(|c| c.id).collect();
    let alejandro_cards: Vec<u32> = alejandro_view.own_cards.iter().map(|c| c.id).collect();
    assert_eq!(diego_cards.len(), 3);
    assert_eq!(alejandro_cards.len(), 2);
    assert!(
        diego_cards
            .iter()
            .all(|card| !alejandro_cards.contains(card))
    );
    assert!(diego_view.host.is_none());
    assert!(game.table.view(&game.display).own_cards.is_empty());
}

#[test]
fn hosts_see_every_held_card() {
    let game = game();
    let host = game.table.view(&game.table.host).host.unwrap();
    assert_eq!(host.held_cards.len(), 5);
    assert_eq!(
        host.held_cards
            .iter()
            .filter(|held| held.player == game.diego.1.value())
            .count(),
        3
    );
}

#[test]
fn hosts_see_suggested_winners_of_pending_claims() {
    let mut game = game();
    game.table.start_drawing();
    let card = game.table.draw_until(bingo_domain::Figure::Line);
    game.table.mark_drawn(card);
    let token = game.table.holder_token(card);
    let applied = game
        .table
        .run(
            &token,
            Command::Claim {
                card: card.value(),
                figure: Figure::Line,
            },
        )
        .unwrap();
    let claim = events(&applied)
        .into_iter()
        .find_map(|event| match event {
            Event::ClaimSubmitted { claim } => Some(claim.id),
            _ => None,
        })
        .unwrap();

    let suggested = game
        .table
        .view(&game.table.host)
        .host
        .unwrap()
        .suggested_line;
    assert_eq!(suggested, vec![claim]);
    let host_events = seen_by(&applied, Role::Host);
    assert!(host_events.iter().any(|event| matches!(
        event,
        Event::SuggestedWinners { figure: Figure::Line, claims } if claims == &vec![claim]
    )));
    assert!(
        seen_by(&applied, Role::Display)
            .iter()
            .all(|event| !matches!(event, Event::SuggestedWinners { .. }))
    );
}

#[test]
fn a_drawn_ball_reaches_every_role() {
    let mut game = game();
    game.table.start_drawing();
    let applied = game.table.host(Command::DrawBall);
    for role in [
        Role::Host,
        Role::Display,
        Role::Player(game.diego.1),
        Role::Player(game.alejandro.1),
    ] {
        assert!(
            seen_by(&applied, role)
                .iter()
                .any(|event| matches!(event, Event::BallDrawn { position: 1, .. }))
        );
    }
}

#[test]
fn marks_reach_only_the_holder_and_hosts() {
    let mut game = game();
    game.table.start_drawing();
    let card = game.table.view(&game.diego.0).own_cards[0].id;
    let applied = loop {
        game.table.host(Command::DrawBall);
        let session = game.table.service.session();
        let numbers = session
            .card(bingo_domain::CardId::new(card))
            .unwrap()
            .numbers();
        if let Some(number) = numbers.intersection(session.drum().drawn()).iter().next() {
            break game
                .table
                .run(
                    &game.diego.0.clone(),
                    Command::Mark {
                        card,
                        number: number.value(),
                    },
                )
                .unwrap();
        }
    };
    let audiences: Vec<Audience> = applied.notices.iter().map(|n| n.audience).collect();
    assert!(!audiences.is_empty());
    let marked = |role| {
        seen_by(&applied, role)
            .iter()
            .any(|event| matches!(event, Event::NumberMarked { .. }))
    };
    assert!(marked(Role::Player(game.diego.1)));
    assert!(marked(Role::Host));
    assert!(!marked(Role::Player(game.alejandro.1)));
    assert!(!marked(Role::Display));
}

#[test]
fn rejected_commands_are_not_recorded() {
    let mut game = game();
    let records = game.table.records.len();
    let length = game.table.service.journal_length();
    assert!(
        game.table
            .run(&game.table.host.clone(), Command::DrawBall)
            .is_err()
    );
    assert_eq!(game.table.records.len(), records);
    assert_eq!(game.table.service.journal_length(), length);
}

#[test]
fn opening_the_next_game_asks_for_a_resync() {
    let mut game = game();
    game.table.start_drawing();
    game.table.win(Figure::Line);
    game.table.win(Figure::Bingo);
    let applied = game.table.host(Command::OpenNextGame);
    assert!(applied.resync);
    assert_eq!(game.table.view(&game.display).public.game.number, 2);
}

#[test]
fn connection_status_follows_the_last_connection_of_a_player() {
    let mut game = game();
    let now = game.table.now;
    let diego = game.diego.0.clone();
    let id = game.diego.1.value();
    let is_connection = |notices: &[bingo_application::Notice], connected: bool| {
        notices.iter().any(|notice| {
            notice.audience == Audience::All
                && notice.event
                    == Event::PlayerConnection {
                        player: id,
                        connected,
                    }
        })
    };

    let phone = game.table.service.connect(&diego, now).unwrap();
    assert!(is_connection(&phone, true));
    let tablet = game.table.service.connect(&diego, now).unwrap();
    assert!(tablet.is_empty());
    assert!(game.table.view(&game.display).public.players[0].connected);

    assert!(game.table.service.disconnect(&diego, now).is_empty());
    let last = game.table.service.disconnect(&diego, now);
    assert!(is_connection(&last, false));
    let view = game.table.view(&game.display);
    assert!(!view.public.players[0].connected);
    assert_eq!(view.public.players[0].cards, 3);
}

#[test]
fn probabilities_are_estimated_while_drawing_and_stale_results_are_discarded() {
    let mut game = game();
    assert!(game.table.service.probability_job().is_none());
    game.table.start_drawing();
    game.table.host(Command::DrawBall);
    let job = game.table.service.probability_job().unwrap();
    let result = job
        .run(
            &WinProbabilityEstimator::new(200),
            &mut SeededRandom::new(3),
        )
        .unwrap();
    assert_eq!(result.after_ball, 1);

    game.table.host(Command::DrawBall);
    assert!(!game.table.service.accept_probabilities(result.clone()));
    assert!(
        game.table
            .view(&game.display)
            .public
            .probabilities
            .is_none()
    );

    let fresh = ProbabilityResult {
        after_ball: 2,
        ..result
    };
    assert!(game.table.service.accept_probabilities(fresh.clone()));
    let total: f64 = fresh.view.bingo.iter().map(|p| p.percent).sum();
    assert!((total - 100.0).abs() < 1e-6);
    assert_eq!(
        game.table.view(&game.display).public.probabilities,
        Some(fresh.view)
    );
    let host = game.table.host.clone();
    for token in [&game.diego.0, &host] {
        assert_eq!(game.table.view(token).public.probabilities, None);
    }
}

#[test]
fn probabilities_disappear_when_the_game_finishes() {
    let mut game = game();
    game.table.start_drawing();
    game.table.host(Command::DrawBall);
    let result = ProbabilityResult {
        game: 1,
        after_ball: 1,
        view: ProbabilitiesView {
            line: None,
            bingo: vec![PlayerProbability {
                player: 1,
                percent: 100.0,
            }],
        },
    };
    assert!(game.table.service.accept_probabilities(result));
    game.table.win(Figure::Line);
    game.table.win(Figure::Bingo);
    assert!(
        game.table
            .view(&game.display)
            .public
            .probabilities
            .is_none()
    );
}

#[test]
fn physical_cards_cannot_be_marked_by_players() {
    let mut game = game();
    game.table.host(Command::RegisterPhysicalCard {
        player: game.diego.1.value(),
        layout: physical_layout(),
    });
    game.table.start_drawing();
    let physical = game
        .table
        .view(&game.diego.0)
        .own_cards
        .into_iter()
        .find(|card| card.on_paper)
        .unwrap();
    let number = loop {
        game.table.host(Command::DrawBall);
        let drawn = &game.table.view(&game.display).public.game.drawn;
        let on_card = physical
            .layout
            .iter()
            .flatten()
            .flatten()
            .find(|n| drawn.contains(n));
        if let Some(number) = on_card {
            break *number;
        }
    };
    let error = game
        .table
        .run(
            &game.diego.0.clone(),
            Command::Mark {
                card: physical.id,
                number,
            },
        )
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::PhysicalCardNotMarkable);
}

#[test]
fn player_join_events_reach_everyone() {
    let mut table = Table::new();
    let (_, applied) = table.join(JoinRole::Player, Some("Diego"), None).unwrap();
    assert!(applied.notices.iter().all(|n| n.audience == Audience::All));
}
