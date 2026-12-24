mod support;

use bingo_application::{
    AppError, DeviceToken, GameCode, HostCode, Role, SessionService, Timestamp,
};
use bingo_domain::SessionError;
use bingo_protocol::{Command, CreateSessionRequest, ErrorCode, Event, JoinRole, ViewRole};
use support::*;

#[test]
fn creating_a_session_gives_codes_and_a_host_device() {
    let table = Table::new();
    let game_code = table.service.game_code().as_str();
    assert_eq!(game_code.len(), 6);
    assert!(!game_code.contains(['0', 'O', '1', 'I', 'L']));
    assert!(table.host_code.as_str().len() >= 10);
    assert_eq!(table.service.role(&table.host).unwrap(), Role::Host);
    assert_eq!(table.view(&table.host).role, ViewRole::Host);
}

#[test]
fn an_invalid_distribution_creates_nothing() {
    let request = CreateSessionRequest {
        line_percentage: 50,
        bingo_percentage: 70,
        ..request()
    };
    let mut random = SeededRandom::new(1);
    let token = DeviceToken::random(&mut random);
    let result = SessionService::create(
        &request,
        GameCode::parse("K7MP2Q").unwrap(),
        HostCode::parse("ABCDEFGHJKMN").unwrap(),
        &token,
        &mut random,
        Timestamp::from_millis(0),
    );
    assert_eq!(result.unwrap_err().code(), ErrorCode::InvalidDistribution);
}

#[test]
fn the_host_code_only_reaches_host_controllers() {
    let mut table = Table::new();
    let display = table.display();
    let (diego, _) = table.player("Diego");
    let host_code = table.host_code.as_str().to_owned();
    for token in [&display, &diego] {
        let json = serde_json::to_string(&table.view(token)).unwrap();
        assert!(!json.contains(&host_code));
        assert!(table.view(token).host.is_none());
    }
    assert_eq!(table.view(&table.host).host.unwrap().host_code, host_code);
}

#[test]
fn a_display_joins_with_the_game_code_and_cannot_send_commands() {
    let mut table = Table::new();
    let display = table.display();
    assert_eq!(table.view(&display).role, ViewRole::Display);

    table.host(Command::AddSeries { count: 1 });
    let before = table.service.public_view(Role::Host);
    let length = table.service.journal_length();
    let error = table
        .run(&display, Command::AddSeries { count: 1 })
        .unwrap_err();
    assert_eq!(error, AppError::Forbidden);
    assert_eq!(table.service.public_view(Role::Host), before);
    assert_eq!(table.service.journal_length(), length);
}

#[test]
fn a_player_joins_with_a_nickname() {
    let mut table = Table::new();
    let (token, applied) = table.join(JoinRole::Player, Some("Diego"), None).unwrap();
    let player = applied.value.player.unwrap();
    assert_eq!(applied.value.role, Role::Player(player));
    assert!(matches!(
        &events(&applied)[..],
        [Event::PlayerJoined { player: summary }] if summary.nickname == "Diego"
    ));
    let view = table.view(&token);
    assert_eq!(view.role, ViewRole::Player);
    assert_eq!(view.me, Some(player.value()));
}

#[test]
fn nicknames_are_unique_regardless_of_case() {
    let mut table = Table::new();
    table.player("Diego");
    let error = table
        .join(JoinRole::Player, Some(" diego "), None)
        .unwrap_err();
    assert_eq!(error, AppError::Domain(SessionError::NameTaken));
    assert_eq!(error.code(), ErrorCode::NicknameTaken);
}

#[test]
fn nicknames_must_have_between_1_and_20_characters() {
    let mut table = Table::new();
    for nickname in [None, Some("   "), Some("123456789012345678901")] {
        let error = table.join(JoinRole::Player, nickname, None).unwrap_err();
        assert_eq!(error, AppError::Domain(SessionError::InvalidName));
        assert_eq!(error.code(), ErrorCode::InvalidNickname);
    }
}

#[test]
fn several_host_controllers_can_control_the_session() {
    let mut table = Table::new();
    let phone = table.second_host();
    assert_eq!(table.service.role(&phone).unwrap(), Role::Host);
    table.run(&phone, Command::AddSeries { count: 1 }).unwrap();
    table.host(Command::AddSeries { count: 1 });
    assert_eq!(table.service.session().available_cards().len(), 4 * 6);
}

#[test]
fn a_wrong_host_code_is_an_invalid_code() {
    let mut table = Table::new();
    for code in [None, Some("ABCDEFGHJKMN"), Some("short")] {
        let error = table.join(JoinRole::Host, None, code).unwrap_err();
        assert_eq!(error, AppError::InvalidCode);
    }
}

#[test]
fn host_codes_are_accepted_in_lowercase() {
    let mut table = Table::new();
    let lower = table.host_code.as_str().to_lowercase();
    assert!(table.join(JoinRole::Host, None, Some(&lower)).is_ok());
}

#[test]
fn unknown_game_codes_and_wrong_host_codes_share_the_same_error() {
    let mut table = Table::new();
    let unknown = GameCode::parse("ZZ").unwrap_err();
    let wrong_host = table
        .join(JoinRole::Host, None, Some("ABCDEFGHJKMN"))
        .unwrap_err();
    assert_eq!(unknown.code(), wrong_host.code());
    assert_eq!(unknown.to_string(), wrong_host.to_string());
}

#[test]
fn a_reconnecting_player_recovers_cards_and_marks() {
    let mut table = Table::new();
    let (diego, player) = table.player("Diego");
    table.quick_pick(player, 2);
    table.start_drawing();
    let card = table.view(&diego).own_cards[0].id;
    let number = loop {
        table.host(Command::DrawBall);
        let drawn = table.service.session().drum().drawn();
        let numbers = table
            .service
            .session()
            .card(bingo_domain::CardId::new(card))
            .unwrap()
            .numbers();
        if let Some(number) = numbers.intersection(drawn).iter().next() {
            break number.value();
        }
    };
    table.run(&diego, Command::Mark { card, number }).unwrap();

    table.service.connect(&diego, table.now).unwrap();
    table.service.disconnect(&diego, table.now);
    assert!(table.service.session().players().any(|p| p.id == player));

    let view = table.view(&diego);
    assert_eq!(view.me, Some(player.value()));
    assert_eq!(view.own_cards.len(), 2);
    let marked = view.own_cards.iter().find(|own| own.id == card).unwrap();
    assert_eq!(marked.marks, vec![number]);
}

#[test]
fn an_unknown_token_is_rejected() {
    let table = Table::new();
    let stranger = DeviceToken::parse("stranger").unwrap().hash();
    assert_eq!(
        table.service.view_for(&stranger).unwrap_err(),
        AppError::InvalidToken
    );
    let mut service = table.service.clone();
    assert_eq!(
        service.connect(&stranger, table.now).unwrap_err(),
        AppError::InvalidToken
    );
}

#[test]
fn regenerating_the_host_code_revokes_other_host_controllers() {
    let mut table = Table::new();
    let tablet = table.second_host();
    let old_code = table.host_code.as_str().to_owned();

    let applied = table.host(Command::RegenerateHostCode);
    let new_code = table.view(&table.host).host.unwrap().host_code;
    assert_ne!(new_code, old_code);
    assert_eq!(applied.revoked, vec![tablet.clone()]);
    assert!(matches!(
        &seen_by(&applied, Role::Host)[..],
        [Event::HostCodeChanged { host_code }] if *host_code == new_code
    ));
    assert!(seen_by(&applied, Role::Display).is_empty());

    assert_eq!(
        table.service.role(&tablet).unwrap_err(),
        AppError::InvalidToken
    );
    assert_eq!(table.service.role(&table.host).unwrap(), Role::Host);
    assert_eq!(
        table
            .join(JoinRole::Host, None, Some(&old_code))
            .unwrap_err(),
        AppError::InvalidCode
    );
    assert!(table.join(JoinRole::Host, None, Some(&new_code)).is_ok());
}

#[test]
fn only_host_controllers_regenerate_the_host_code() {
    let mut table = Table::new();
    let (diego, _) = table.player("Diego");
    let error = table.run(&diego, Command::RegenerateHostCode).unwrap_err();
    assert_eq!(error, AppError::Forbidden);
}

#[test]
fn views_never_contain_device_tokens() {
    let mut table = Table::new();
    let mut random = SeededRandom::new(99);
    let tokens: Vec<DeviceToken> = (0..3).map(|_| DeviceToken::random(&mut random)).collect();
    let mut hashes = Vec::new();
    for (index, token) in tokens.iter().enumerate() {
        let nickname = format!("Player {index}");
        let applied = table
            .service
            .join(
                &request_for(JoinRole::Player, Some(&nickname), None, None),
                token,
                MAX_DEVICES,
                table.now,
            )
            .unwrap();
        assert!(applied.value.player.is_some());
        hashes.push(token.hash());
    }
    for hash in &hashes {
        let json = serde_json::to_string(&table.view(hash)).unwrap();
        for token in &tokens {
            assert!(!json.contains(token.as_str()));
            assert!(
                !json.contains(
                    serde_json::to_string(&token.hash())
                        .unwrap()
                        .trim_matches('"')
                )
            );
        }
    }
}

#[test]
fn joining_a_closed_session_is_rejected() {
    let mut table = Table::new();
    table.host(Command::CloseSession);
    let error = table.join(JoinRole::Display, None, None).unwrap_err();
    assert_eq!(error, AppError::Domain(SessionError::SessionClosed));
}

#[test]
fn a_session_rejects_devices_beyond_its_limit() {
    let mut table = Table::new();
    for _ in 1..MAX_DEVICES {
        table.display();
    }
    let error = table.join(JoinRole::Display, None, None).unwrap_err();
    assert_eq!(error, AppError::SessionFull);
}
