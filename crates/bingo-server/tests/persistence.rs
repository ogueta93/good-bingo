mod support;

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use bingo_application::{
    CodeGenerator, DeviceToken, GameCode, HostCode, LinkCode, SessionService, Timestamp,
};
use bingo_domain::RandomSource;
use bingo_protocol::{Command, CreateSessionRequest, Currency, ErrorCode, GamePhase};
use bingo_server::journal::SqliteJournal;
use reqwest::StatusCode;
use serde_json::json;
use support::*;

struct Counter(usize);

impl RandomSource for Counter {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 += 1;
        self.0 % upper
    }
}

impl CodeGenerator for Counter {
    fn game_code(&mut self) -> GameCode {
        GameCode::random(self)
    }

    fn host_code(&mut self) -> HostCode {
        HostCode::random(self)
    }

    fn link_code(&mut self) -> LinkCode {
        LinkCode::random(self)
    }
}

fn hours_ago(hours: u64) -> Timestamp {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    Timestamp::from_millis(now - hours * 60 * 60 * 1_000)
}

async fn store_session(
    journal: &SqliteJournal,
    code: &str,
    created_hours_ago: u64,
    closed_hours_ago: Option<u64>,
) {
    let mut random = Counter(code.len());
    let token = DeviceToken::random(&mut random);
    let (mut service, record) = SessionService::create(
        &CreateSessionRequest {
            price_cents: 100,
            line_percentage: 30,
            bingo_percentage: 70,
            series: 1,
            currency: Currency::Eur,
            rounding: false,
        },
        GameCode::parse(code).unwrap(),
        HostCode::random(&mut random),
        &token,
        &mut random,
        hours_ago(created_hours_ago),
    )
    .unwrap();
    let game_code = GameCode::parse(code).unwrap();
    journal.create(&game_code, &record).await.unwrap();
    if let Some(closed) = closed_hours_ago {
        let applied = service
            .execute(
                &token.hash(),
                Command::CloseSession,
                &mut Counter(0),
                &mut Counter(0),
                hours_ago(closed),
            )
            .unwrap();
        journal
            .append(&game_code, 1, &applied.record)
            .await
            .unwrap();
    }
}

#[tokio::test]
async fn sessions_are_restored_after_a_restart() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let display = server
        .join_ok(json!({ "code": session.game_code, "role": "display" }))
        .await;

    let (mut host, _) = server.device(&session.token).await;
    let (mut player, _) = server.device(&diego.token).await;
    player
        .command(Command::QuickPick {
            player: None,
            count: 2,
        })
        .await;
    host.command(Command::SetPaid {
        player: diego.player.unwrap(),
        paid: true,
    })
    .await;
    host.command(Command::StartDrawing).await;
    let mut marked = None;
    while marked.is_none() {
        host.command(Command::DrawBall).await;
        let (_, view) = server.device(&diego.token).await;
        let drawn = view.public.game.drawn.clone();
        let card = &view.own_cards[0];
        marked = card
            .layout
            .iter()
            .flatten()
            .flatten()
            .find(|number| drawn.contains(number))
            .map(|number| (card.id, *number));
    }
    let (card, number) = marked.unwrap();
    player.command(Command::Mark { card, number }).await;
    let (_, before) = server.device(&session.token).await;
    drop((host, player));
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    let (_, host_view) = server.device(&session.token).await;
    let (_, player_view) = server.device(&diego.token).await;
    let (_, display_view) = server.device(&display.token).await;

    assert_eq!(host_view.public.game, before.public.game);
    assert_eq!(host_view.public.stats, before.public.stats);
    assert_eq!(host_view.host, before.host);
    assert_eq!(display_view.public.game.drawn, before.public.game.drawn);
    assert_eq!(player_view.me, diego.player);
    let restored = player_view
        .own_cards
        .iter()
        .find(|own| own.id == card)
        .unwrap();
    assert_eq!(restored.marks, vec![number]);
    assert_eq!(host_view.public.game.phase, GamePhase::Drawing);
    assert_eq!(host_view.public.auto_draw.interval_seconds, None);
    server
        .join_ok(
            json!({ "code": session.game_code, "role": "host", "hostCode": session.host_code }),
        )
        .await;
    server.stop().await;
}

#[tokio::test]
async fn auto_draw_is_off_after_a_restart() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let (mut host, _) = server.device(&session.token).await;
    let (mut player, _) = server.device(&diego.token).await;
    player
        .command(Command::QuickPick {
            player: None,
            count: 1,
        })
        .await;
    host.command(Command::SetPaid {
        player: diego.player.unwrap(),
        paid: true,
    })
    .await;
    host.command(Command::StartDrawing).await;
    host.command(Command::SetAutoDraw {
        interval_seconds: Some(60),
    })
    .await;
    drop((host, player));
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    let (_, view) = server.device(&session.token).await;
    assert_eq!(view.public.auto_draw.interval_seconds, None);
    assert_eq!(view.public.auto_draw.next_draw_at, None);
    server.stop().await;
}

#[tokio::test]
async fn a_storage_failure_rejects_the_command_and_keeps_memory_in_sync() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let (mut host, _) = server.device(&session.token).await;
    let (mut player, _) = server.device(&diego.token).await;
    player
        .command(Command::QuickPick {
            player: None,
            count: 1,
        })
        .await;
    host.command(Command::SetPaid {
        player: diego.player.unwrap(),
        paid: true,
    })
    .await;
    host.command(Command::StartDrawing).await;
    host.command(Command::DrawBall).await;

    let saboteur = sqlx::SqlitePool::connect(&format!("sqlite:{}", dir.database().display()))
        .await
        .unwrap();
    sqlx::query(
        "CREATE TRIGGER sabotage BEFORE INSERT ON journal BEGIN SELECT RAISE(ABORT, 'disk full'); END",
    )
    .execute(&saboteur)
    .await
    .unwrap();

    assert_eq!(
        host.request(Command::DrawBall).await,
        Err(ErrorCode::StorageError)
    );
    let (_, view) = server.device(&session.token).await;
    assert_eq!(view.public.game.drawn.len(), 1);

    sqlx::query("DROP TRIGGER sabotage")
        .execute(&saboteur)
        .await
        .unwrap();
    host.command(Command::DrawBall).await;
    let (_, view) = server.device(&session.token).await;
    let drawn = view.public.game.drawn;
    assert_eq!(drawn.len(), 2);
    drop((host, player));
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    let (_, view) = server.device(&session.token).await;
    assert_eq!(view.public.game.drawn, drawn);
    server.stop().await;
}

async fn execute(database: &std::path::Path, sql: &str) {
    let pool = sqlx::SqlitePool::connect(&format!("sqlite:{}", database.display()))
        .await
        .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(sql.to_owned()))
        .execute(&pool)
        .await
        .unwrap();
}

#[tokio::test]
async fn unreadable_sessions_do_not_stop_the_others() {
    let dir = TempDir::new();
    let journal = SqliteJournal::open(&dir.database(), None).await.unwrap();
    for code in ["AAAAAA", "BBBBBB", "CCCCCC", "DDDDDD"] {
        store_session(&journal, code, 1, None).await;
    }
    store_session(&journal, "EEEEEE", 3, Some(1)).await;
    execute(
        &dir.database(),
        r#"UPDATE journal SET record = '{"version":10,"broken":true}' WHERE game_code = 'AAAAAA';
        UPDATE journal SET record = '{"version":3,"command":"gone"}' WHERE game_code = 'BBBBBB';
        UPDATE journal SET record = 'garbage' WHERE game_code = 'CCCCCC';
        UPDATE journal SET sequence = 2 WHERE game_code = 'EEEEEE' AND sequence = 1;"#,
    )
    .await;

    let server = TestServer::start(&dir.database()).await;
    for (code, status) in [
        ("AAAAAA", StatusCode::NOT_FOUND),
        ("BBBBBB", StatusCode::NOT_FOUND),
        ("CCCCCC", StatusCode::NOT_FOUND),
        ("DDDDDD", StatusCode::OK),
        ("EEEEEE", StatusCode::NOT_FOUND),
    ] {
        let (actual, _) = server
            .join(json!({ "code": code, "role": "display" }))
            .await;
        assert_eq!(actual, status, "{code}");
    }
    let mut stored = journal.codes().await.unwrap();
    stored.sort();
    assert_eq!(stored, vec!["AAAAAA", "CCCCCC", "DDDDDD", "EEEEEE"]);
    server.stop().await;
}

#[tokio::test]
async fn a_session_that_cannot_be_recovered_stops_drawing() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let (mut host, _) = server.device(&session.token).await;
    host.command(Command::QuickPick {
        player: diego.player,
        count: 1,
    })
    .await;
    host.command(Command::SetPaid {
        player: diego.player.unwrap(),
        paid: true,
    })
    .await;
    host.command(Command::StartDrawing).await;
    host.command(Command::SetAutoDraw {
        interval_seconds: Some(3),
    })
    .await;
    let code = GameCode::parse(&session.game_code).unwrap();
    let journal = SqliteJournal::open(&dir.database(), None).await.unwrap();
    let stored = journal.load(&code).await.unwrap();

    execute(
        &dir.database(),
        "UPDATE journal SET sequence = sequence + 100;
        CREATE TRIGGER sabotage BEFORE INSERT ON journal BEGIN SELECT RAISE(ABORT, 'disk full'); END;",
    )
    .await;
    host.socket
        .send_json(&bingo_protocol::ClientMessage::Command {
            request_id: 99,
            command: Command::DrawBall,
        })
        .await;
    assert!(host.socket.is_closed().await);

    execute(
        &dir.database(),
        "DROP TRIGGER sabotage; UPDATE journal SET sequence = sequence - 100;",
    )
    .await;
    tokio::time::sleep(Duration::from_secs(8)).await;
    assert_eq!(journal.load(&code).await.unwrap(), stored);
    let (status, _) = server
        .join(json!({ "code": session.game_code, "role": "display" }))
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    server.device(&session.token).await;
    server.stop().await;
}

#[tokio::test]
async fn expired_sessions_are_deleted_and_recent_ones_kept() {
    let dir = TempDir::new();
    let journal = SqliteJournal::open(&dir.database(), None).await.unwrap();
    store_session(&journal, "AAAAAA", 7, None).await;
    store_session(&journal, "BBBBBB", 30, Some(25)).await;
    store_session(&journal, "CCCCCC", 1, None).await;
    store_session(&journal, "DDDDDD", 30, Some(1)).await;

    let server = TestServer::start(&dir.database()).await;
    let mut remaining = Vec::new();
    for _ in 0..50 {
        remaining = journal.codes().await.unwrap();
        if remaining.len() == 2 {
            break;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    remaining.sort();
    assert_eq!(remaining, vec!["CCCCCC", "DDDDDD"]);

    for (code, status) in [
        ("AAAAAA", StatusCode::NOT_FOUND),
        ("BBBBBB", StatusCode::NOT_FOUND),
        ("CCCCCC", StatusCode::OK),
    ] {
        let (actual, _) = server
            .join(json!({ "code": code, "role": "display" }))
            .await;
        assert_eq!(actual, status, "{code}");
    }
    let (closed, body) = server
        .join(json!({ "code": "DDDDDD", "role": "display" }))
        .await;
    assert_eq!(closed, StatusCode::BAD_REQUEST);
    assert_eq!(body["code"], "session_closed");
    server.stop().await;
}

const STORAGE_KEY: &str = "a storage key that is long enough";

fn stored_bytes(database: &std::path::Path) -> Vec<u8> {
    ["", "-wal"]
        .into_iter()
        .filter_map(|suffix| std::fs::read(format!("{}{suffix}", database.display())).ok())
        .flatten()
        .collect()
}

fn contains(bytes: &[u8], text: &str) -> bool {
    bytes
        .windows(text.len())
        .any(|window| window == text.as_bytes())
}

#[tokio::test]
async fn stored_sessions_reveal_nothing_without_the_key() {
    let dir = TempDir::new();
    let encrypted = || config(&dir.database(), &[("STORAGE_KEY", STORAGE_KEY)]);
    let server = TestServer::start_with(encrypted()).await;
    let session = server.create().await;
    server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Zutano" }))
        .await;
    let stored = stored_bytes(&dir.database());
    assert!(contains(&stored, &session.game_code));
    assert!(!contains(&stored, &session.host_code));
    assert!(!contains(&stored, "Zutano"));
    server.stop().await;

    let without_key = TestServer::start(&dir.database()).await;
    let (status, _) = without_key
        .join(json!({ "code": session.game_code, "role": "display" }))
        .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    without_key.stop().await;

    let server = TestServer::start_with(encrypted()).await;
    let (_, view) = server.device(&session.token).await;
    assert_eq!(view.host.unwrap().host_code, session.host_code);
    server.stop().await;
}

#[tokio::test]
async fn turning_encryption_on_keeps_the_sessions() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    server.stop().await;

    for _ in 0..2 {
        let server =
            TestServer::start_with(config(&dir.database(), &[("STORAGE_KEY", STORAGE_KEY)])).await;
        let (mut host, _) = server.device(&session.token).await;
        host.command(Command::AddSeries { count: 1 }).await;
        server.stop().await;
    }
}

#[cfg(unix)]
#[tokio::test]
async fn only_the_owner_can_read_the_database_files() {
    use std::os::unix::fs::PermissionsExt;

    let dir = TempDir::new();
    std::fs::write(dir.database(), []).unwrap();
    std::fs::set_permissions(dir.database(), std::fs::Permissions::from_mode(0o644)).unwrap();
    let server = TestServer::start(&dir.database()).await;
    server.create().await;
    for suffix in ["", "-wal", "-shm"] {
        let file = format!("{}{suffix}", dir.database().display());
        let mode = std::fs::metadata(&file).unwrap().permissions().mode();
        assert_eq!(mode & 0o777, 0o600, "{file}");
    }
    server.stop().await;
}

#[tokio::test]
async fn a_full_server_replaces_only_abandoned_sessions() {
    let dir = TempDir::new();
    let journal = SqliteJournal::open(&dir.database(), None).await.unwrap();
    store_session(&journal, "AAAAAA", 1, None).await;
    let limited = config(&dir.database(), &[("MAX_ACTIVE_SESSIONS", "1")]);
    let server = TestServer::start_with(limited).await;

    let session = server.create().await;
    assert_eq!(journal.codes().await.unwrap(), vec![session.game_code]);

    let (status, body) = server
        .post(
            "/api/sessions",
            json!({ "priceCents": 100, "linePercentage": 30, "bingoPercentage": 70, "series": 1 }),
        )
        .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(body["code"], "server_full");
    server.stop().await;
}
