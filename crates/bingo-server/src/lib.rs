mod actor;
mod adapters;
pub mod config;
mod directory;
mod http;
pub mod journal;
mod rate_limit;
mod state;
mod ws;

use std::net::SocketAddr;
use std::sync::Arc;

use axum::Router;
use axum::http::{HeaderValue, Method, header};
use axum::routing::{get, post};
use bingo_application::{JOURNAL_VERSION, SessionService};
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;

use crate::config::Config;
use crate::journal::{JournalError, SqliteJournal};
use crate::state::AppState;

pub struct Server {
    listener: tokio::net::TcpListener,
    state: Arc<AppState>,
}

impl Server {
    pub async fn bind(config: Config) -> Result<Self, Box<dyn std::error::Error>> {
        let journal = SqliteJournal::open(&config.database_path).await?;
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
        axum::serve(
            self.listener,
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
    let stored = state.journal.load_all().await?;
    let mut directory = state.directory.lock().await;
    for (code, records) in stored {
        if records
            .first()
            .is_some_and(|first| first.version < JOURNAL_VERSION)
        {
            state.journal.delete(&code).await?;
            tracing::warn!(game = %code.as_str(), "discarded a session stored with an older journal version");
            continue;
        }
        match SessionService::replay(&records) {
            Ok(service) => {
                let tokens: Vec<_> = service.device_tokens().cloned().collect();
                let handle = actor::spawn(service, state.actor_context());
                directory.insert(code, tokens, handle);
            }
            Err(error) => {
                tracing::error!(game = %code.as_str(), %error, "could not restore a session");
            }
        }
    }
    tracing::info!(sessions = directory.registry.len(), "sessions restored");
    Ok(())
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("shutting down");
}
