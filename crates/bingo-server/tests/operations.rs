mod support;

use bingo_protocol::{ErrorCode, PROTOCOL_VERSION, ServerMessage};
use reqwest::StatusCode;
use serde_json::json;
use support::*;

fn code_of(body: &serde_json::Value) -> &str {
    body["code"].as_str().unwrap_or_default()
}

#[tokio::test]
async fn health_answers_ok_while_storage_works() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let response = server.http.get(server.url("/health")).send().await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    server.stop().await;
}

#[tokio::test]
async fn sessions_beyond_the_limit_are_rejected() {
    let dir = TempDir::new();
    let server =
        TestServer::start_with(config(&dir.database(), &[("MAX_ACTIVE_SESSIONS", "1")])).await;
    server.create().await;
    let (status, body) = server
        .post(
            "/api/sessions",
            json!({ "priceCents": 100, "linePercentage": 30, "bingoPercentage": 70, "series": 1 }),
        )
        .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(code_of(&body), "server_full");
    server.stop().await;
}

#[tokio::test]
async fn invalid_session_requests_create_nothing() {
    let dir = TempDir::new();
    let server =
        TestServer::start_with(config(&dir.database(), &[("MAX_ACTIVE_SESSIONS", "1")])).await;
    let (status, body) = server
        .post(
            "/api/sessions",
            json!({ "priceCents": 100, "linePercentage": 50, "bingoPercentage": 70, "series": 1 }),
        )
        .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(code_of(&body), "invalid_distribution");
    server.create().await;
    server.stop().await;
}

#[tokio::test]
async fn devices_beyond_the_session_limit_are_rejected() {
    let dir = TempDir::new();
    let server =
        TestServer::start_with(config(&dir.database(), &[("MAX_DEVICES_PER_SESSION", "2")])).await;
    let session = server.create().await;
    server
        .join_ok(json!({ "code": session.game_code, "role": "display" }))
        .await;
    let (status, body) = server
        .join(json!({ "code": session.game_code, "role": "display" }))
        .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(code_of(&body), "session_full");
    server.stop().await;
}

#[tokio::test]
async fn unknown_game_codes_and_wrong_host_codes_look_the_same() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let unknown = server
        .join(json!({ "code": "ZZZZZZ", "role": "display" }))
        .await;
    let wrong_host = server
        .join(json!({ "code": session.game_code, "role": "host", "hostCode": "ABCDEFGHJKMN" }))
        .await;
    assert_eq!(unknown.0, StatusCode::NOT_FOUND);
    assert_eq!(unknown, wrong_host);
    assert_eq!(code_of(&unknown.1), "invalid_code");
    server.stop().await;
}

#[tokio::test]
async fn game_codes_are_accepted_in_lowercase() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    server
        .join_ok(json!({ "code": session.game_code.to_lowercase(), "role": "display" }))
        .await;
    server.stop().await;
}

#[tokio::test]
async fn too_many_failed_joins_are_rate_limited() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    for _ in 0..10 {
        let (status, _) = server
            .join(json!({ "code": "ZZZZZZ", "role": "display" }))
            .await;
        assert_eq!(status, StatusCode::NOT_FOUND);
    }
    let (status, body) = server
        .join(json!({ "code": session.game_code, "role": "display" }))
        .await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
    assert_eq!(code_of(&body), "rate_limited");
    server.stop().await;
}

#[tokio::test]
async fn forwarded_addresses_are_used_only_when_trusted() {
    let dir = TempDir::new();
    let server =
        TestServer::start_with(config(&dir.database(), &[("TRUST_PROXY_HEADERS", "true")])).await;
    let session = server.create().await;
    let join_from = |address: &'static str, code: String| {
        let request = server
            .http
            .post(server.url("/api/sessions/join"))
            .header("X-Forwarded-For", address)
            .json(&json!({ "code": code, "role": "display" }));
        async move { request.send().await.unwrap().status() }
    };
    for _ in 0..10 {
        join_from("203.0.113.1", "ZZZZZZ".into()).await;
    }
    assert_eq!(
        join_from("203.0.113.1", session.game_code.clone()).await,
        StatusCode::TOO_MANY_REQUESTS
    );
    assert_eq!(
        join_from("203.0.113.2", session.game_code.clone()).await,
        StatusCode::OK
    );
    server.stop().await;
}

#[tokio::test]
async fn cors_allows_only_configured_origins() {
    let dir = TempDir::new();
    let server = TestServer::start_with(config(
        &dir.database(),
        &[("ALLOWED_ORIGINS", "https://bingo.github.io")],
    ))
    .await;
    let preflight = |origin: &'static str| {
        server
            .http
            .request(reqwest::Method::OPTIONS, server.url("/api/sessions"))
            .header("Origin", origin)
            .header("Access-Control-Request-Method", "POST")
            .header("Access-Control-Request-Headers", "content-type")
            .send()
    };
    let allowed = preflight("https://bingo.github.io").await.unwrap();
    assert_eq!(
        allowed.headers()["access-control-allow-origin"],
        "https://bingo.github.io"
    );
    let denied = preflight("https://evil.example").await.unwrap();
    assert!(
        denied
            .headers()
            .get("access-control-allow-origin")
            .is_none()
    );
    server.stop().await;
}

#[tokio::test]
async fn websockets_from_other_origins_are_refused() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    for origin in [Some("https://evil.example"), None] {
        let error = server.socket_from(origin).await.err().expect("refused");
        let refused = matches!(
            error,
            tokio_tungstenite::tungstenite::Error::Http(ref response)
                if response.status() == StatusCode::FORBIDDEN
        );
        assert!(refused, "{origin:?}: {error}");
    }
    server.stop().await;
}

#[tokio::test]
async fn oversized_messages_close_the_connection() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let (mut host, _) = server.device(&session.token).await;
    host.socket.send_text("x".repeat(70 * 1024)).await;
    assert!(host.socket.is_closed().await);
    server.stop().await;
}

#[tokio::test]
async fn malformed_messages_are_answered_and_the_connection_stays_open() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let (mut host, _) = server.device(&session.token).await;
    host.socket.send_text("{\"type\":\"command\"}".into()).await;
    let code = host
        .expect(|message| match message {
            ServerMessage::Rejected {
                request_id: None,
                code,
                ..
            } => Some(code),
            _ => None,
        })
        .await;
    assert_eq!(code, ErrorCode::MalformedMessage);
    host.command(bingo_protocol::Command::AddSeries { count: 1 })
        .await;
    server.stop().await;
}

async fn first_reply(server: &TestServer, first: String) -> (Option<ServerMessage>, bool) {
    let mut socket = server.socket().await;
    socket.send_text(first).await;
    let reply = socket.receive().await;
    (reply, socket.is_closed().await)
}

fn rejected_code(message: Option<ServerMessage>) -> ErrorCode {
    match message {
        Some(ServerMessage::Rejected { code, .. }) => code,
        other => panic!("expected a rejection, got {other:?}"),
    }
}

#[tokio::test]
async fn connections_must_start_with_a_valid_hello() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;

    let command = json!({ "type": "command", "requestId": 1, "command": { "type": "drawBall" } });
    let (reply, closed) = first_reply(&server, command.to_string()).await;
    assert_eq!(rejected_code(reply), ErrorCode::Unauthenticated);
    assert!(closed);

    let outdated = json!({ "type": "hello", "protocolVersion": 99, "token": session.token });
    let (reply, closed) = first_reply(&server, outdated.to_string()).await;
    assert_eq!(rejected_code(reply), ErrorCode::UnsupportedVersion);
    assert!(closed);

    let stranger = json!({ "type": "hello", "protocolVersion": PROTOCOL_VERSION, "token": "0123456789abcdef0123456789abcdef" });
    let (reply, closed) = first_reply(&server, stranger.to_string()).await;
    assert_eq!(rejected_code(reply), ErrorCode::InvalidToken);
    assert!(closed);

    server.stop().await;
}

#[tokio::test]
async fn private_data_stays_out_of_the_other_views() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;
    let session = server.create().await;
    let player = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let display = server
        .join_ok(json!({ "code": session.game_code, "role": "display" }))
        .await;
    for token in [&player.token, &display.token] {
        let (_, view) = server.device(token).await;
        let json = serde_json::to_string(&view).unwrap();
        assert!(!json.contains(&session.host_code));
        assert!(!json.contains(&session.token));
    }
    let (_, player_view) = server.device(&player.token).await;
    assert!(
        !serde_json::to_string(&player_view)
            .unwrap()
            .contains(&display.token)
    );
    server.stop().await;
}
