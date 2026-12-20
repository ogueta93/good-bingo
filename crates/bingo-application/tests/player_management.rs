mod support;

use bingo_application::{AppError, Audience, Role, TokenHash};
use bingo_domain::{Figure as DomainFigure, PlayerId};
use bingo_protocol::{Command, ErrorCode, Event, Figure, JoinRole};
use support::*;

fn add_player(table: &mut Table, nickname: &str) -> PlayerId {
    let applied = table.host(Command::AddPlayer {
        nickname: nickname.to_owned(),
    });
    events(&applied)
        .into_iter()
        .find_map(|event| match event {
            Event::PlayerJoined { player } => Some(PlayerId::new(player.id)),
            _ => None,
        })
        .unwrap()
}

fn link_code(table: &mut Table, player: PlayerId) -> String {
    let applied = table.host(Command::GenerateLinkCode {
        player: player.value(),
    });
    events(&applied)
        .into_iter()
        .find_map(|event| match event {
            Event::LinkCodeGenerated { link } => Some(link.code),
            _ => None,
        })
        .unwrap()
}

fn link(table: &mut Table, player: PlayerId) -> TokenHash {
    let code = link_code(table, player);
    let (token, applied) = table.link(&code.to_lowercase()).unwrap();
    assert_eq!(applied.value.player, Some(player));
    table.players.insert(player, token.clone());
    token
}

#[test]
fn the_host_adds_a_device_less_player() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    let view = table.view(&table.host.clone());
    let summary = view
        .public
        .players
        .iter()
        .find(|player| player.id == carmen.value())
        .unwrap();
    assert_eq!(summary.nickname, "Carmen");
    assert!(!summary.linked);
    assert!(!summary.connected);
}

#[test]
fn added_player_names_follow_nickname_rules() {
    let mut table = Table::new();
    table.player("Diego");
    let host = table.host.clone();
    let error = table
        .run(
            &host,
            Command::AddPlayer {
                nickname: "DIEGO".into(),
            },
        )
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::NicknameTaken);
}

#[test]
fn a_link_code_binds_a_phone_to_a_device_less_player() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    table.host(Command::RegisterPhysicalCard {
        player: carmen.value(),
        layout: physical_layout(),
    });

    let token = link(&mut table, carmen);

    let view = table.view(&token);
    assert_eq!(view.me, Some(carmen.value()));
    assert_eq!(view.own_cards.len(), 1);
    assert!(view.own_cards[0].on_paper);
    let host_view = table.view(&table.host.clone()).host.unwrap();
    assert!(host_view.link_codes.is_empty());
    let summary = table
        .view(&token)
        .public
        .players
        .into_iter()
        .find(|player| player.id == carmen.value())
        .unwrap();
    assert!(summary.linked);
}

#[test]
fn linking_a_player_reaches_everyone() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    let code = link_code(&mut table, carmen);
    let (_, applied) = table.link(&code).unwrap();
    let expected = vec![Event::PlayerLinked {
        player: carmen.value(),
    }];
    assert_eq!(seen_by(&applied, Role::Display), expected);
    assert_eq!(seen_by(&applied, Role::Host), expected);
}

#[test]
fn link_codes_are_single_use() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    let code = link_code(&mut table, carmen);
    table.link(&code).unwrap();
    assert_eq!(table.link(&code).unwrap_err(), AppError::InvalidCode);
}

#[test]
fn unknown_link_codes_are_invalid_codes() {
    let mut table = Table::new();
    assert_eq!(table.link("ZZZZZZZZ").unwrap_err(), AppError::InvalidCode);
}

#[test]
fn a_new_link_code_replaces_the_previous_one() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    let first = link_code(&mut table, carmen);
    table.advance(1);
    let second = link_code(&mut table, carmen);
    assert_ne!(first, second);
    let host_view = table.view(&table.host.clone()).host.unwrap();
    assert_eq!(host_view.link_codes.len(), 1);
    assert_eq!(host_view.link_codes[0].code, second);
    assert_eq!(table.link(&first).unwrap_err(), AppError::InvalidCode);
}

#[test]
fn link_codes_only_reach_hosts() {
    let mut table = Table::new();
    let carmen = add_player(&mut table, "Carmen");
    let (diego, _) = table.player("Diego");
    let display = table.display();
    let applied = table.host(Command::GenerateLinkCode {
        player: carmen.value(),
    });

    assert!(seen_by(&applied, Role::Display).is_empty());
    assert!(seen_by(&applied, Role::Player(carmen)).is_empty());
    assert!(
        applied
            .notices
            .iter()
            .all(|notice| notice.audience == Audience::Hosts)
    );
    assert!(table.view(&diego).host.is_none());
    assert!(table.view(&display).host.is_none());
}

#[test]
fn only_hosts_add_players_generate_link_codes_release_resting_cards_and_correct() {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    let display = table.display();
    let commands = [
        Command::AddPlayer {
            nickname: "Carmen".into(),
        },
        Command::GenerateLinkCode {
            player: diego_id.value(),
        },
        Command::ReleaseRestingCards {
            player: diego_id.value(),
        },
        Command::CorrectWinners {
            line: vec![],
            bingo: vec![1],
        },
    ];
    let length = table.service.journal_length();
    for command in commands {
        for token in [&diego, &display] {
            let error = table.run(token, command.clone()).unwrap_err();
            assert_eq!(error, AppError::Forbidden, "{command:?}");
        }
    }
    assert_eq!(table.service.journal_length(), length);
}

#[test]
fn players_manage_only_themselves() {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    let display = table.display();
    let commands = |player: PlayerId| {
        vec![
            Command::RenamePlayer {
                player: player.value(),
                nickname: "Someone".into(),
            },
            Command::SetResting {
                player: player.value(),
                resting: true,
            },
            Command::RemovePlayer {
                player: player.value(),
            },
        ]
    };
    for command in commands(alejandro) {
        assert_eq!(table.run(&diego, command.clone()), Err(AppError::Forbidden));
        assert_eq!(table.run(&display, command), Err(AppError::Forbidden));
    }

    table
        .run(
            &diego,
            Command::RenamePlayer {
                player: diego_id.value(),
                nickname: "Diego G.".into(),
            },
        )
        .unwrap();
    table
        .run(
            &diego,
            Command::SetResting {
                player: diego_id.value(),
                resting: true,
            },
        )
        .unwrap();

    let view = table.view(&diego);
    let me = view
        .public
        .players
        .iter()
        .find(|player| player.id == diego_id.value())
        .unwrap();
    assert_eq!(me.nickname, "Diego G.");
    assert!(me.resting);
}

#[test]
fn hosts_manage_any_player() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    table.host(Command::SetResting {
        player: diego.value(),
        resting: true,
    });
    let applied = table.host(Command::ReleaseRestingCards {
        player: diego.value(),
    });
    let released = events(&applied)
        .into_iter()
        .filter(|event| matches!(event, Event::HeldCardRemoved { .. }))
        .count();
    assert_eq!(released, 2);
    table.host(Command::RenamePlayer {
        player: diego.value(),
        nickname: "Dieguito".into(),
    });
    let applied = table.host(Command::RemovePlayer {
        player: diego.value(),
    });
    assert_eq!(applied.revoked.len(), 1);
}

#[test]
fn player_management_events_reach_everyone() {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    let renamed = table
        .run(
            &diego,
            Command::RenamePlayer {
                player: diego_id.value(),
                nickname: "Diego G.".into(),
            },
        )
        .unwrap();
    let rested = table
        .run(
            &diego,
            Command::SetResting {
                player: diego_id.value(),
                resting: true,
            },
        )
        .unwrap();
    assert_eq!(
        seen_by(&renamed, Role::Display),
        vec![Event::PlayerRenamed {
            player: diego_id.value(),
            nickname: "Diego G.".into(),
        }]
    );
    assert_eq!(
        seen_by(&rested, Role::Display),
        vec![Event::PlayerRestingChanged {
            player: diego_id.value(),
            resting: true,
        }]
    );
    assert!(!renamed.resync);
}

#[test]
fn a_leaving_player_loses_every_device_and_link_code() {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    let second_phone = link(&mut table, diego_id);
    let pending = link_code(&mut table, diego_id);
    table.quick_pick(diego_id, 2);

    let applied = table
        .run(
            &diego,
            Command::RemovePlayer {
                player: diego_id.value(),
            },
        )
        .unwrap();

    let mut revoked = applied.revoked.clone();
    revoked.sort();
    let mut expected = vec![diego.clone(), second_phone.clone()];
    expected.sort();
    assert_eq!(revoked, expected);
    assert!(applied.resync);
    assert!(
        seen_by(&applied, Role::Display).contains(&Event::PlayerLeft {
            player: diego_id.value()
        })
    );
    assert_eq!(
        table.service.view_for(&diego).unwrap_err(),
        AppError::InvalidToken
    );
    assert_eq!(table.link(&pending).unwrap_err(), AppError::InvalidCode);
    let view = table.view(&table.host.clone());
    assert!(view.public.players.iter().all(|p| p.id != diego_id.value()));
    let stats = view
        .public
        .stats
        .player_ranking
        .iter()
        .find(|stats| stats.player == diego_id.value());
    assert!(stats.is_none_or(|stats| stats.left));
}

#[test]
fn a_player_who_left_can_be_replaced_by_a_new_one_with_the_same_name() {
    let mut table = Table::new();
    let (diego, diego_id) = table.player("Diego");
    table
        .run(
            &diego,
            Command::RemovePlayer {
                player: diego_id.value(),
            },
        )
        .unwrap();
    let (_, applied) = table.join(JoinRole::Player, Some("Diego"), None).unwrap();
    assert_ne!(applied.value.player, Some(diego_id));
}

#[test]
fn paper_cards_cannot_be_registered_once_drawing_started() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    table.start_drawing();
    let carmen = add_player(&mut table, "Carmen");
    let host = table.host.clone();

    let error = table
        .run(
            &host,
            Command::RegisterPhysicalCard {
                player: carmen.value(),
                layout: physical_layout(),
            },
        )
        .unwrap_err();

    assert_eq!(error.code(), ErrorCode::SelectionClosed);
    assert_eq!(table.view(&host).public.game.prize_pool_cents, 200);
}

#[test]
fn an_expelled_player_is_announced_to_everyone() {
    let mut table = Table::new();
    let (diego_token, diego) = table.player("Diego");

    let applied = table.host(Command::RemovePlayer {
        player: diego.value(),
    });

    let expelled = Event::PlayerExpelled {
        nickname: "Diego".into(),
    };
    assert!(seen_by(&applied, Role::Display).contains(&expelled));
    assert!(seen_by(&applied, Role::Host).contains(&expelled));
    assert!(applied.revoked.contains(&diego_token));
}

#[test]
fn a_player_leaving_on_their_own_is_not_expelled() {
    let mut table = Table::new();
    let (diego_token, diego) = table.player("Diego");

    let applied = table
        .run(
            &diego_token,
            Command::RemovePlayer {
                player: diego.value(),
            },
        )
        .unwrap();

    assert!(
        !events(&applied)
            .iter()
            .any(|event| matches!(event, Event::PlayerExpelled { .. }))
    );
}

#[test]
fn correcting_a_finished_game_asks_for_a_resync() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    table.start_drawing();
    let winner = table.win(Figure::Bingo);

    let corrected = table.host(Command::CorrectWinners {
        line: vec![],
        bingo: vec![winner.value()],
    });

    assert!(corrected.resync);
    let settlement = seen_by(&corrected, Role::Display)
        .into_iter()
        .find_map(|event| match event {
            Event::GameCorrected { settlement, .. } => Some(settlement),
            _ => None,
        })
        .unwrap();
    assert_eq!(settlement.pool_cents, 200);
    assert!(table.first_card_with(DomainFigure::Bingo).is_some());
}

#[test]
fn invalid_winners_are_rejected_with_their_own_code() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 1);
    table.quick_pick(alejandro, 1);
    table.start_drawing();
    let winner = table.win(Figure::Bingo);
    let loser = table
        .service
        .session()
        .game_cards()
        .map(|played| played.id)
        .find(|card| *card != winner)
        .unwrap();
    let host = table.host.clone();
    let error = table
        .run(
            &host,
            Command::CorrectWinners {
                line: vec![],
                bingo: vec![loser.value()],
            },
        )
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::InvalidWinner);
}

#[test]
fn releasing_cards_of_a_player_who_is_not_resting_is_rejected() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    let host = table.host.clone();
    let error = table
        .run(
            &host,
            Command::ReleaseRestingCards {
                player: diego.value(),
            },
        )
        .unwrap_err();
    assert_eq!(error.code(), ErrorCode::PlayerNotResting);
}
