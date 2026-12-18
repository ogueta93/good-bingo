mod support;

use std::collections::BTreeSet;

use bingo_application::{
    DeviceToken, GameCode, HostCode, JOURNAL_VERSION, SessionService, Timestamp,
};
use bingo_domain::RandomSource;
use bingo_protocol::{
    Command, CreateSessionRequest, ErrorCode, Event, Figure, GamePhase, HeldCardView,
    ServerMessage, SessionView,
};
use bingo_server::journal::SqliteJournal;
use reqwest::StatusCode;
use serde_json::json;
use support::*;

type Layout = Vec<Vec<Option<u8>>>;

fn paper_layout(first: u8) -> Layout {
    vec![
        vec![
            Some(first),
            None,
            Some(21),
            None,
            Some(41),
            None,
            Some(61),
            None,
            Some(81),
        ],
        vec![
            Some(5),
            Some(12),
            None,
            Some(32),
            None,
            Some(52),
            None,
            Some(72),
            None,
        ],
        vec![
            None,
            Some(15),
            None,
            Some(35),
            None,
            Some(55),
            None,
            Some(75),
            Some(90),
        ],
    ]
}

async fn add_player(host: &mut Device, nickname: &str) -> u32 {
    host.command(Command::AddPlayer {
        nickname: nickname.to_owned(),
    })
    .await;
    host.expect_event(|event| match event {
        Event::PlayerJoined { player } if player.nickname == nickname => Some(player.id),
        _ => None,
    })
    .await
}

async fn link_code(host: &mut Device, player: u32) -> String {
    host.command(Command::GenerateLinkCode { player }).await;
    host.expect_event(|event| match event {
        Event::LinkCodeGenerated { link } if link.player == player => Some(link.code),
        _ => None,
    })
    .await
}

async fn hello_rejection(server: &TestServer, token: &str) -> ErrorCode {
    let mut socket = server.socket().await;
    socket.hello(token).await;
    match socket.receive().await {
        Some(ServerMessage::Rejected { code, .. }) => code,
        other => panic!("expected a rejection, got {other:?}"),
    }
}

fn held_cards(view: SessionView) -> Vec<HeldCardView> {
    view.host.unwrap().held_cards
}

fn completes_bingo(card: &HeldCardView, drawn: &BTreeSet<u8>) -> bool {
    card.card
        .layout
        .iter()
        .flatten()
        .flatten()
        .all(|number| drawn.contains(number))
}

#[tokio::test]
async fn a_phone_links_to_a_device_less_player_with_a_link_code() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let (mut host, _) = server.device(&session.token).await;
    let carmen = add_player(&mut host, "Carmen").await;
    host.command(Command::RegisterPhysicalCard {
        player: carmen,
        layout: paper_layout(1),
    })
    .await;
    let code = link_code(&mut host, carmen).await;

    let linked = server
        .join_ok(
            json!({ "code": session.game_code, "role": "player", "linkCode": code.to_lowercase() }),
        )
        .await;

    assert_eq!(linked.player, Some(carmen));
    let (_, view) = server.device(&linked.token).await;
    assert_eq!(view.me, Some(carmen));
    assert_eq!(view.own_cards.len(), 1);
    assert!(view.own_cards[0].on_paper);
    let (status, body) = server
        .join(json!({ "code": session.game_code, "role": "player", "linkCode": code }))
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert_eq!(body["code"], "invalid_code");
    server.stop().await;
}

#[tokio::test]
async fn a_player_who_leaves_is_disconnected_everywhere() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let diego_id = diego.player.unwrap();
    let (mut host, _) = server.device(&session.token).await;
    let code = link_code(&mut host, diego_id).await;
    let tablet = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "linkCode": code }))
        .await;
    let (mut phone, _) = server.device(&diego.token).await;
    let (mut second, _) = server.device(&tablet.token).await;

    phone
        .command(Command::RemovePlayer { player: diego_id })
        .await;

    assert!(phone.socket.is_closed().await);
    assert!(second.socket.is_closed().await);
    assert_eq!(
        hello_rejection(&server, &diego.token).await,
        ErrorCode::InvalidToken
    );
    assert_eq!(
        hello_rejection(&server, &tablet.token).await,
        ErrorCode::InvalidToken
    );
    let (_, view) = server.device(&session.token).await;
    assert!(view.public.players.is_empty());
    server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    server.stop().await;
}

struct Counter(usize);

impl RandomSource for Counter {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 += 1;
        self.0 % upper
    }
}

#[tokio::test]
async fn sessions_from_an_older_journal_version_are_discarded() {
    let dir = TempDir::new();
    let journal = SqliteJournal::open(&dir.database()).await.unwrap();
    let mut random = Counter(3);
    let code = GameCode::random(&mut random);
    let (_, mut record) = SessionService::create(
        &CreateSessionRequest {
            price_cents: 100,
            line_percentage: 30,
            bingo_percentage: 70,
            series: 1,
        },
        code.clone(),
        HostCode::random(&mut random),
        &DeviceToken::random(&mut random),
        &mut random,
        Timestamp::from_millis(1_000),
    )
    .unwrap();
    record.version = JOURNAL_VERSION - 1;
    journal.create(&code, &record).await.unwrap();
    drop(journal);

    let server = TestServer::start(&dir.database()).await;
    let (status, _) = server
        .join(json!({ "code": code.as_str(), "role": "display" }))
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    server.stop().await;

    let journal = SqliteJournal::open(&dir.database()).await.unwrap();
    assert!(journal.load_all().await.unwrap().is_empty());
}

#[tokio::test]
async fn a_late_paper_player_and_a_corrected_game_survive_a_restart() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let display = server
        .join_ok(json!({ "code": session.game_code, "role": "display" }))
        .await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let (mut host, _) = server.device(&session.token).await;
    let (mut screen, _) = server.device(&display.token).await;
    let (mut phone, _) = server.device(&diego.token).await;
    phone.command(Command::QuickPick { count: 2 }).await;
    host.command(Command::StartDrawing).await;
    host.command(Command::DrawBall).await;
    host.command(Command::Pause).await;

    let carmen = add_player(&mut host, "Carmen").await;
    host.command(Command::Resume).await;
    assert_eq!(
        host.request(Command::RegisterPhysicalCard {
            player: carmen,
            layout: paper_layout(1),
        })
        .await,
        Err(ErrorCode::GameNotPaused)
    );
    host.command(Command::Pause).await;
    host.command(Command::RegisterPhysicalCard {
        player: carmen,
        layout: paper_layout(1),
    })
    .await;
    let pool = screen
        .expect_event(|event| match event {
            Event::LateCardAdded {
                prize_pool_cents, ..
            } => Some(prize_pool_cents),
            _ => None,
        })
        .await;
    assert_eq!(pool, 300);
    host.command(Command::Resume).await;

    let (_, view) = server.device(&session.token).await;
    let cards = held_cards(view);
    assert_eq!(cards.len(), 3);
    let mut drawn: BTreeSet<u8> = BTreeSet::new();
    let (_, view) = server.device(&session.token).await;
    drawn.extend(view.public.game.drawn);
    let winner = loop {
        if let Some(card) = cards.iter().find(|card| completes_bingo(card, &drawn)) {
            break card;
        }
        host.command(Command::DrawBall).await;
        let number = host
            .expect_event(|event| match event {
                Event::BallDrawn { number, .. } => Some(number),
                _ => None,
            })
            .await;
        drawn.insert(number);
    };
    host.command(Command::Claim {
        card: winner.card.id,
        figure: Figure::Line,
    })
    .await;
    let line = host
        .expect_event(|event| match event {
            Event::SuggestedWinners {
                figure: Figure::Line,
                claims,
            } => Some(claims),
            _ => None,
        })
        .await;
    host.command(Command::Pause).await;
    host.command(Command::Resolve {
        figure: Figure::Line,
        claims: line,
    })
    .await;
    host.command(Command::Resume).await;
    if winner.card.on_paper {
        host.command(Command::Claim {
            card: winner.card.id,
            figure: Figure::Bingo,
        })
        .await;
    } else {
        for number in winner.card.layout.iter().flatten().flatten() {
            phone
                .command(Command::Mark {
                    card: winner.card.id,
                    number: *number,
                })
                .await;
        }
        phone
            .command(Command::Claim {
                card: winner.card.id,
                figure: Figure::Bingo,
            })
            .await;
    }
    host.command(Command::Pause).await;
    let suggested = host
        .expect_event(|event| match event {
            Event::SuggestedWinners {
                figure: Figure::Bingo,
                claims,
            } => Some(claims),
            _ => None,
        })
        .await;
    host.command(Command::Resolve {
        figure: Figure::Bingo,
        claims: suggested,
    })
    .await;

    host.command(Command::RegisterPhysicalCard {
        player: carmen,
        layout: paper_layout(3),
    })
    .await;
    host.command(Command::CorrectWinners {
        line: vec![],
        bingo: vec![winner.card.id],
    })
    .await;
    let corrected = screen
        .expect_event(|event| match event {
            Event::GameCorrected { settlement, .. } if settlement.payouts.len() == 1 => {
                Some(settlement)
            }
            _ => None,
        })
        .await;
    assert_eq!(corrected.pool_cents, 400);
    assert_eq!(corrected.payouts[0].card, winner.card.id);
    assert_eq!(corrected.payouts[0].figure, Figure::Bingo);
    assert_eq!(corrected.payouts[0].amount_cents, 400);
    let (_, before) = server.device(&session.token).await;
    assert_eq!(before.public.game.phase, GamePhase::Finished);
    drop((host, screen, phone));
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    let (_, after) = server.device(&session.token).await;
    assert_eq!(after.public.game, before.public.game);
    assert_eq!(after.public.stats, before.public.stats);
    assert_eq!(after.public.stats.games_played, 1);
    assert_eq!(after.public.stats.total_pools_cents, 400);
    server.stop().await;
}
