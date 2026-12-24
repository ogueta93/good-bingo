#![allow(dead_code)]

use std::net::SocketAddr;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::Duration;

use bingo_protocol::{
    ClientMessage, Command, CreateSessionResponse, ErrorCode, Event, JoinResponse,
    PROTOCOL_VERSION, ServerMessage, SessionView,
};
use bingo_server::Server;
use bingo_server::config::Config;
use futures_util::{SinkExt, StreamExt};
use reqwest::StatusCode;
use serde_json::{Value, json};
use tokio::net::TcpStream;
use tokio::sync::oneshot;
use tokio::task::JoinHandle;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream};

pub const ORIGIN: &str = "http://localhost:7069";
const WAIT: Duration = Duration::from_secs(5);

pub struct TempDir(PathBuf);

impl TempDir {
    pub fn new() -> Self {
        static COUNTER: AtomicU32 = AtomicU32::new(0);
        let name = format!(
            "good-bingo-test-{}-{}",
            std::process::id(),
            COUNTER.fetch_add(1, Ordering::SeqCst)
        );
        let path = std::env::temp_dir().join(name);
        std::fs::create_dir_all(&path).unwrap();
        Self(path)
    }

    pub fn database(&self) -> PathBuf {
        self.0.join("bingo.sqlite")
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

pub fn config(database: &Path, variables: &[(&str, &str)]) -> Config {
    let database = database.to_string_lossy().into_owned();
    Config::from_lookup(|name| {
        variables
            .iter()
            .find(|(variable, _)| *variable == name)
            .map(|(_, value)| value.to_string())
            .or_else(|| match name {
                "BIND_ADDRESS" => Some("127.0.0.1:0".into()),
                "DATABASE_PATH" => Some(database.clone()),
                _ => None,
            })
    })
    .unwrap()
}

pub struct TestServer {
    pub addr: SocketAddr,
    pub http: reqwest::Client,
    shutdown: Option<oneshot::Sender<()>>,
    task: Option<JoinHandle<()>>,
}

impl TestServer {
    pub async fn start(database: &Path) -> Self {
        Self::start_with(config(database, &[])).await
    }

    pub async fn start_with(config: Config) -> Self {
        let server = Server::bind(config).await.unwrap();
        let addr = server.local_addr().unwrap();
        let (shutdown, signal) = oneshot::channel::<()>();
        let task = tokio::spawn(async move {
            server
                .serve(async {
                    let _ = signal.await;
                })
                .await
                .unwrap();
        });
        Self {
            addr,
            http: reqwest::Client::new(),
            shutdown: Some(shutdown),
            task: Some(task),
        }
    }

    /// A server that runs in its own process.
    pub fn remote(addr: SocketAddr) -> Self {
        Self {
            addr,
            http: reqwest::Client::new(),
            shutdown: None,
            task: None,
        }
    }

    pub async fn stop(mut self) {
        if let Some(shutdown) = self.shutdown.take() {
            let _ = shutdown.send(());
        }
        if let Some(task) = self.task.take() {
            let _ = tokio::time::timeout(WAIT, task).await;
        }
    }

    pub fn url(&self, path: &str) -> String {
        format!("http://{}{path}", self.addr)
    }

    pub async fn post(&self, path: &str, body: Value) -> (StatusCode, Value) {
        let response = self
            .http
            .post(self.url(path))
            .header("Origin", ORIGIN)
            .json(&body)
            .send()
            .await
            .unwrap();
        let status = response.status();
        (status, response.json().await.unwrap_or(Value::Null))
    }

    pub async fn create(&self) -> CreateSessionResponse {
        let (status, body) = self
            .post(
                "/api/sessions",
                json!({ "priceCents": 100, "linePercentage": 30, "bingoPercentage": 70, "series": 2 }),
            )
            .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        serde_json::from_value(body).unwrap()
    }

    pub async fn join(&self, body: Value) -> (StatusCode, Value) {
        self.post("/api/sessions/join", body).await
    }

    pub async fn join_ok(&self, body: Value) -> JoinResponse {
        let (status, body) = self.join(body).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        serde_json::from_value(body).unwrap()
    }

    pub async fn socket(&self) -> Socket {
        self.socket_from(Some(ORIGIN)).await.unwrap()
    }

    pub async fn socket_from(
        &self,
        origin: Option<&str>,
    ) -> Result<Socket, tokio_tungstenite::tungstenite::Error> {
        let mut request = format!("ws://{}/api/ws", self.addr)
            .into_client_request()
            .unwrap();
        if let Some(origin) = origin {
            request
                .headers_mut()
                .insert("Origin", origin.parse().unwrap());
        }
        let (stream, _) = tokio_tungstenite::connect_async(request).await?;
        Ok(Socket {
            stream,
            next_request: 1,
        })
    }

    pub async fn device(&self, token: &str) -> (Device, SessionView) {
        let mut socket = self.socket().await;
        socket.hello(token).await;
        match socket.receive().await {
            Some(ServerMessage::Snapshot { view }) => (Device { socket }, *view),
            other => panic!("expected a snapshot, got {other:?}"),
        }
    }
}

pub struct Socket {
    stream: WebSocketStream<MaybeTlsStream<TcpStream>>,
    next_request: u32,
}

impl Socket {
    pub async fn send_json(&mut self, value: &impl serde::Serialize) {
        let text = serde_json::to_string(value).unwrap();
        self.send_text(text).await;
    }

    pub async fn send_text(&mut self, text: String) {
        let _ = self.stream.send(Message::Text(text.into())).await;
    }

    pub async fn hello(&mut self, token: &str) {
        self.send_json(&ClientMessage::Hello {
            protocol_version: PROTOCOL_VERSION,
            token: token.to_owned(),
        })
        .await;
    }

    pub async fn receive(&mut self) -> Option<ServerMessage> {
        loop {
            let message = tokio::time::timeout(WAIT, self.stream.next())
                .await
                .expect("timed out waiting for a server message")?;
            match message.ok()? {
                Message::Text(text) => return Some(serde_json::from_str(text.as_str()).unwrap()),
                Message::Close(_) => return None,
                _ => {}
            }
        }
    }

    pub async fn is_closed(&mut self) -> bool {
        loop {
            match tokio::time::timeout(WAIT, self.stream.next()).await {
                Ok(None) | Ok(Some(Err(_))) | Ok(Some(Ok(Message::Close(_)))) => return true,
                Ok(Some(Ok(_))) => {}
                Err(_) => return false,
            }
        }
    }
}

pub struct Device {
    pub socket: Socket,
}

impl Device {
    pub async fn request(&mut self, command: Command) -> Result<(), ErrorCode> {
        let request_id = self.socket.next_request;
        self.socket.next_request += 1;
        self.socket
            .send_json(&ClientMessage::Command {
                request_id,
                command,
            })
            .await;
        loop {
            match self.socket.receive().await {
                Some(ServerMessage::Accepted { request_id: id }) if id == request_id => {
                    return Ok(());
                }
                Some(ServerMessage::Rejected {
                    request_id: Some(id),
                    code,
                    ..
                }) if id == request_id => return Err(code),
                Some(_) => {}
                None => panic!("connection closed while waiting for request {request_id}"),
            }
        }
    }

    pub async fn command(&mut self, command: Command) {
        let description = format!("{command:?}");
        self.request(command)
            .await
            .unwrap_or_else(|code| panic!("{description} rejected with {code:?}"));
    }

    pub async fn expect<T>(&mut self, mut pick: impl FnMut(ServerMessage) -> Option<T>) -> T {
        loop {
            let message = self
                .socket
                .receive()
                .await
                .expect("connection closed while waiting for a message");
            if let Some(found) = pick(message) {
                return found;
            }
        }
    }

    pub async fn expect_event<T>(&mut self, mut pick: impl FnMut(Event) -> Option<T>) -> T {
        self.expect(|message| match message {
            ServerMessage::Event { event } => pick(event),
            _ => None,
        })
        .await
    }

    pub async fn snapshot(&mut self) -> SessionView {
        self.expect(|message| match message {
            ServerMessage::Snapshot { view } => Some(*view),
            _ => None,
        })
        .await
    }
}
