#![cfg(unix)]

mod support;

use std::io::{BufRead, BufReader};
use std::path::Path;
use std::process::{Child, Command as Process, Stdio};
use std::time::{Duration, Instant};

use serde_json::json;
use support::*;

const STOP_LIMIT: Duration = Duration::from_secs(2);

/// The real program, listening on a free port that it reports in its log.
fn start(database: &Path) -> (Child, String) {
    let mut child = Process::new(env!("CARGO_BIN_EXE_bingo-server"))
        .env("BIND_ADDRESS", "127.0.0.1:0")
        .env("DATABASE_PATH", database)
        .env("ALLOWED_ORIGINS", ORIGIN)
        .env("RUST_LOG", "info")
        .env("NO_COLOR", "1")
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut log = BufReader::new(child.stdout.take().unwrap()).lines();
    let address = log
        .by_ref()
        .map_while(Result::ok)
        .find_map(|line| Some(line.split_once("bind_address=")?.1.trim().to_owned()))
        .expect("the server reports its address");
    std::thread::spawn(move || log.for_each(drop));
    (child, address)
}

async fn stop(mut child: Child) -> Duration {
    let asked = Instant::now();
    let sent = Process::new("kill")
        .args(["-TERM", &child.id().to_string()])
        .status()
        .unwrap();
    assert!(sent.success());
    while asked.elapsed() < STOP_LIMIT * 2 {
        if let Some(status) = child.try_wait().unwrap() {
            assert!(status.success(), "{status}");
            return asked.elapsed();
        }
        tokio::time::sleep(Duration::from_millis(20)).await;
    }
    child.kill().unwrap();
    panic!("the server did not stop");
}

#[tokio::test]
async fn the_system_can_stop_the_server_with_devices_connected() {
    let dir = TempDir::new();
    let (child, address) = start(&dir.database());
    let server = TestServer::remote(address.parse().unwrap());
    let session = server.create().await;
    server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let _connected = server.device(&session.token).await;
    assert!(stop(child).await < STOP_LIMIT);

    let (child, address) = start(&dir.database());
    let server = TestServer::remote(address.parse().unwrap());
    let (_, view) = server.device(&session.token).await;
    assert_eq!(view.public.players[0].nickname, "Diego");
    stop(child).await;
}
