use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use axum::body::Bytes;
use axum::extract::ws::{Message, WebSocket};
use axum::extract::{ConnectInfo, State, WebSocketUpgrade};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use bingo_application::{AppError, DeviceToken};
use bingo_protocol::{ClientMessage, ErrorCode, PROTOCOL_VERSION, ServerMessage};
use futures_util::stream::{SplitSink, SplitStream};
use futures_util::{SinkExt, StreamExt};
use tokio::sync::mpsc;
use tokio::time::{Instant, MissedTickBehavior};

use crate::actor::{self, ConnectionId, Outgoing, SessionHandle, protocol_rejection, rejection};
use crate::config::Keepalive;
use crate::http::client_address;
use crate::pending::PendingConnection;
use crate::state::AppState;

const HELLO_TIMEOUT: Duration = Duration::from_secs(10);
const MAX_MESSAGE_BYTES: usize = 64 * 1024;

type Stream = SplitStream<WebSocket>;

struct Sink {
    socket: SplitSink<WebSocket, Message>,
    timeout: Duration,
}

impl Sink {
    async fn send(&mut self, message: Message) -> bool {
        matches!(
            tokio::time::timeout(self.timeout, self.socket.send(message)).await,
            Ok(Ok(()))
        )
    }
}

enum Incoming {
    Text(String),
    Alive,
    Closed,
}

pub async fn upgrade(
    State(state): State<Arc<AppState>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    upgrade: WebSocketUpgrade,
) -> Response {
    if !state.is_allowed_origin(headers.get(header::ORIGIN)) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let address = client_address(&headers, peer, state.config.trust_proxy_headers);
    let Some(pending) = state.pending_connections.admit(address) else {
        return StatusCode::TOO_MANY_REQUESTS.into_response();
    };
    upgrade
        .max_message_size(MAX_MESSAGE_BYTES)
        .max_frame_size(MAX_MESSAGE_BYTES)
        .on_upgrade(move |socket| serve(state, socket, pending))
}

async fn serve(state: Arc<AppState>, socket: WebSocket, pending: PendingConnection) {
    let keepalive = state.config.keepalive;
    let (sender, mut stream) = socket.split();
    let mut sink = Sink {
        socket: sender,
        timeout: keepalive.send_timeout,
    };
    let authenticated = authenticate(&state, &mut sink, &mut stream).await;
    drop(pending);
    let Some((handle, connection, outbox)) = authenticated else {
        sink.send(Message::Close(None)).await;
        return;
    };
    relay(
        &handle,
        connection,
        outbox,
        &mut sink,
        &mut stream,
        keepalive,
    )
    .await;
    handle.disconnect(connection).await;
    sink.send(Message::Close(None)).await;
}

async fn authenticate(
    state: &AppState,
    sink: &mut Sink,
    stream: &mut Stream,
) -> Option<(SessionHandle, ConnectionId, mpsc::Receiver<Outgoing>)> {
    let first = match tokio::time::timeout(HELLO_TIMEOUT, next_text(stream)).await {
        Ok(Some(text)) => text,
        Ok(None) => return None,
        Err(_) => {
            reply(
                sink,
                &protocol_rejection(ErrorCode::Unauthenticated, "no hello received in time"),
            )
            .await;
            return None;
        }
    };
    let token = match serde_json::from_str::<ClientMessage>(&first) {
        Ok(ClientMessage::Hello {
            protocol_version,
            token,
        }) if protocol_version == PROTOCOL_VERSION => token,
        Ok(ClientMessage::Hello { .. }) => {
            let message = format!("this server speaks protocol version {PROTOCOL_VERSION}");
            reply(
                sink,
                &protocol_rejection(ErrorCode::UnsupportedVersion, &message),
            )
            .await;
            return None;
        }
        _ => {
            reply(
                sink,
                &protocol_rejection(
                    ErrorCode::Unauthenticated,
                    "the first message must be hello",
                ),
            )
            .await;
            return None;
        }
    };
    match connect(state, &token).await {
        Ok(connected) => {
            let (handle, connection, outbox, view) = connected;
            reply(
                sink,
                &ServerMessage::Snapshot {
                    view: Box::new(view),
                },
            )
            .await;
            Some((handle, connection, outbox))
        }
        Err(error) => {
            reply(sink, &rejection(&error)).await;
            None
        }
    }
}

async fn connect(
    state: &AppState,
    token: &str,
) -> Result<
    (
        SessionHandle,
        ConnectionId,
        mpsc::Receiver<Outgoing>,
        bingo_protocol::SessionView,
    ),
    AppError,
> {
    let hash = DeviceToken::parse(token)
        .map_err(|_| AppError::InvalidToken)?
        .hash();
    let handle = state
        .directory
        .by_token(&hash)
        .await
        .ok_or(AppError::InvalidToken)?;
    let (sender, receiver) = actor::outbox();
    let connected = handle.connect(hash, sender).await?;
    Ok((handle, connected.id, receiver, connected.view))
}

async fn relay(
    handle: &SessionHandle,
    connection: ConnectionId,
    mut outbox: mpsc::Receiver<Outgoing>,
    sink: &mut Sink,
    stream: &mut Stream,
    keepalive: Keepalive,
) {
    let mut heartbeat = tokio::time::interval(keepalive.heartbeat);
    heartbeat.set_missed_tick_behavior(MissedTickBehavior::Delay);
    let mut silent_until = Instant::now() + keepalive.max_silence;
    loop {
        tokio::select! {
            _ = tokio::time::sleep_until(silent_until) => return,
            _ = heartbeat.tick() => {
                if !sink.send(Message::Ping(Bytes::new())).await
                    || !reply(sink, &ServerMessage::Heartbeat).await
                {
                    return;
                }
            }
            outgoing = outbox.recv() => match outgoing {
                Some(Outgoing::Message(message)) => {
                    if !reply(sink, &message).await {
                        return;
                    }
                }
                Some(Outgoing::Close) | None => return,
            },
            incoming = next_incoming(stream) => {
                silent_until = Instant::now() + keepalive.max_silence;
                let text = match incoming {
                    Incoming::Text(text) => text,
                    Incoming::Alive => continue,
                    Incoming::Closed => return,
                };
                match serde_json::from_str::<ClientMessage>(&text) {
                    Ok(ClientMessage::Command { request_id, command }) => {
                        handle.command(connection, request_id, command).await;
                    }
                    Ok(ClientMessage::Hello { .. }) | Err(_) => {
                        let rejected = protocol_rejection(ErrorCode::MalformedMessage, "expected a command message");
                        if !reply(sink, &rejected).await {
                            return;
                        }
                    }
                }
            }
        }
    }
}

async fn next_text(stream: &mut Stream) -> Option<String> {
    loop {
        match next_incoming(stream).await {
            Incoming::Text(text) => return Some(text),
            Incoming::Alive => {}
            Incoming::Closed => return None,
        }
    }
}

async fn next_incoming(stream: &mut Stream) -> Incoming {
    match stream.next().await {
        Some(Ok(Message::Text(text))) => Incoming::Text(text.as_str().to_owned()),
        Some(Ok(Message::Binary(bytes))) => {
            Incoming::Text(String::from_utf8_lossy(&bytes).into_owned())
        }
        Some(Ok(Message::Ping(_) | Message::Pong(_))) => Incoming::Alive,
        Some(Ok(Message::Close(_)) | Err(_)) | None => Incoming::Closed,
    }
}

async fn reply(sink: &mut Sink, message: &ServerMessage) -> bool {
    match serde_json::to_string(message) {
        Ok(json) => sink.send(Message::Text(json.into())).await,
        Err(error) => {
            tracing::error!(%error, "could not serialize a server message");
            false
        }
    }
}
