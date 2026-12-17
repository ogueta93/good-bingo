use std::sync::Arc;
use std::time::Duration;

use axum::extract::ws::{Message, WebSocket};
use axum::extract::{State, WebSocketUpgrade};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use bingo_application::{AppError, DeviceToken};
use bingo_protocol::{ClientMessage, ErrorCode, PROTOCOL_VERSION, ServerMessage};
use futures_util::stream::{SplitSink, SplitStream};
use futures_util::{SinkExt, StreamExt};
use tokio::sync::mpsc;

use crate::actor::{self, ConnectionId, Outgoing, SessionHandle, protocol_rejection, rejection};
use crate::state::AppState;

const HELLO_TIMEOUT: Duration = Duration::from_secs(10);
const MAX_MESSAGE_BYTES: usize = 64 * 1024;

type Sink = SplitSink<WebSocket, Message>;
type Stream = SplitStream<WebSocket>;

pub async fn upgrade(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    upgrade: WebSocketUpgrade,
) -> Response {
    if !state.is_allowed_origin(headers.get(header::ORIGIN)) {
        return StatusCode::FORBIDDEN.into_response();
    }
    upgrade
        .max_message_size(MAX_MESSAGE_BYTES)
        .max_frame_size(MAX_MESSAGE_BYTES)
        .on_upgrade(move |socket| serve(state, socket))
}

async fn serve(state: Arc<AppState>, socket: WebSocket) {
    let (mut sink, mut stream) = socket.split();
    let Some((handle, connection, outbox)) = authenticate(&state, &mut sink, &mut stream).await
    else {
        let _ = sink.send(Message::Close(None)).await;
        return;
    };
    relay(&handle, connection, outbox, &mut sink, &mut stream).await;
    handle.disconnect(connection).await;
    let _ = sink.send(Message::Close(None)).await;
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
) {
    loop {
        tokio::select! {
            outgoing = outbox.recv() => match outgoing {
                Some(Outgoing::Message(message)) => {
                    if !reply(sink, &message).await {
                        return;
                    }
                }
                Some(Outgoing::Close) | None => return,
            },
            incoming = next_text(stream) => match incoming {
                Some(text) => match serde_json::from_str::<ClientMessage>(&text) {
                    Ok(ClientMessage::Command { request_id, command }) => {
                        handle.command(connection, request_id, command).await;
                    }
                    Ok(ClientMessage::Hello { .. }) | Err(_) => {
                        let rejected = protocol_rejection(ErrorCode::MalformedMessage, "expected a command message");
                        if !reply(sink, &rejected).await {
                            return;
                        }
                    }
                },
                None => return,
            },
        }
    }
}

async fn next_text(stream: &mut Stream) -> Option<String> {
    while let Some(message) = stream.next().await {
        match message.ok()? {
            Message::Text(text) => return Some(text.as_str().to_owned()),
            Message::Binary(bytes) => return Some(String::from_utf8_lossy(&bytes).into_owned()),
            Message::Close(_) => return None,
            Message::Ping(_) | Message::Pong(_) => {}
        }
    }
    None
}

async fn reply(sink: &mut Sink, message: &ServerMessage) -> bool {
    match serde_json::to_string(message) {
        Ok(json) => sink.send(Message::Text(json.into())).await.is_ok(),
        Err(error) => {
            tracing::error!(%error, "could not serialize a server message");
            false
        }
    }
}
