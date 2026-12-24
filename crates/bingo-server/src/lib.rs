mod actor;
mod adapters;
pub mod config;
mod directory;
mod http;
pub mod journal;
mod pending;
mod rate_limit;
pub mod record_cipher;
mod state;
mod ws;

use std::net::SocketAddr;
use std::sync::Arc;

use axum::Router;
use axum::http::{HeaderValue, Method, header};
use axum::routing::{get, post};
use axum::serve::ListenerExt;
use bingo_application::{AppError, GameCode, JOURNAL_VERSION, SessionService};
use thiserror::Error;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;

use crate::config::Config;
use crate::journal::{JournalError, SqliteJournal};
use crate::state::AppState;

#[derive(Debug, Error)]
enum RestoreError {
    #[error(transparent)]
    Journal(#[from] JournalError),
    #[error(transparent)]
    Session(#[from] AppError),
}

pub struct Server {
    listener: tokio::net::TcpListener,
    state: Arc<AppState>,
}

impl Server {
    pub async fn bind(config: Config) -> Result<Self, Box<dyn std::error::Error>> {
        let journal =
            SqliteJournal::open(&config.database_path, config.storage_cipher.clone()).await?;
        if config.storage_cipher.is_none() {
            tracing::warn!("STORAGE_KEY is not set: sessions are stored without encryption");
        }
        let listener = tokio::net::TcpListener::bind(config.bind_address).await?;
        let state = Arc::new(AppState::new(config, journal));
        restore(&state).await?;
        Ok(Self { listener, state })
    }

    pub fn local_addr(&self) -> std::io::Result<SocketAddr> {
        self.listener.local_addr()
    }

    pub async fn serve(
        self,
        shutdown: impl Future<Output = ()> + Send + 'static,
    ) -> std::io::Result<()> {
        tracing::info!(bind_address = %self.local_addr()?, "server listening");
        // Without this, an event sent right after a reply waits about 40 ms for its acknowledgement.
        let listener = self.listener.tap_io(|stream| {
            if let Err(error) = stream.set_nodelay(true) {
                tracing::debug!(%error, "could not disable the send delay");
            }
        });
        axum::serve(
            listener,
            router(self.state).into_make_service_with_connect_info::<SocketAddr>(),
        )
        .with_graceful_shutdown(shutdown)
        .await
    }
}

pub async fn run(config: Config) -> Result<(), Box<dyn std::error::Error>> {
    Server::bind(config).await?.serve(shutdown_signal()).await?;
    Ok(())
}

fn router(state: Arc<AppState>) -> Router {
    let cors = cors(&state.config.allowed_origins);
    Router::new()
        .route("/api/sessions", post(http::create_session))
        .route("/api/sessions/join", post(http::join_session))
        .route("/api/ws", get(ws::upgrade))
        .route("/health", get(http::health))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

fn cors(origins: &[String]) -> CorsLayer {
    let origins: Vec<HeaderValue> = origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();
    CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::GET, Method::POST])
        .allow_headers([header::CONTENT_TYPE])
}

async fn restore(state: &AppState) -> Result<(), JournalError> {
    for raw in state.journal.codes().await? {
        if let Err(error) = restore_session(state, &raw).await {
            tracing::error!(game = %raw, %error, "skipped a stored session that could not be restored");
        }
    }
    let sessions = state.directory.lock().await.registry.len();
    tracing::info!(sessions, "sessions restored");
    Ok(())
}

async fn restore_session(state: &AppState, raw: &str) -> Result<(), RestoreError> {
    let code = GameCode::parse(raw)?;
    if state.journal.version(&code).await? < JOURNAL_VERSION {
        state.journal.delete(&code).await?;
        tracing::warn!(game = %code, "discarded a session stored with an older journal version");
        return Ok(());
    }
    let service = SessionService::replay(&state.journal.load(&code).await?)?;
    let tokens: Vec<_> = service.device_tokens().cloned().collect();
    let handle = actor::spawn(service, state.actor_context());
    state.directory.lock().await.insert(code, tokens, handle);
    Ok(())
}

async fn shutdown_signal() {
    tokio::select! {
        _ = tokio::signal::ctrl_c() => {}
        () = stop_requested() => {}
    }
    tracing::info!("shutting down");
}

/// The signal that Docker and systemd send to stop a process.
#[cfg(unix)]
async fn stop_requested() {
    use tokio::signal::unix::{SignalKind, signal};

    match signal(SignalKind::terminate()) {
        Ok(mut terminate) => {
            terminate.recv().await;
        }
        Err(error) => {
            tracing::warn!(%error, "cannot listen for the stop signal");
            std::future::pending::<()>().await;
        }
    }
}

#[cfg(not(unix))]
async fn stop_requested() {
    std::future::pending::<()>().await;
}
