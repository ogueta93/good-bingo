use std::sync::Arc;
use std::time::Duration;

use axum::http::HeaderValue;
use bingo_application::ExpiryPolicy;
use tokio::sync::Mutex;

use crate::actor::ActorContext;
use crate::config::Config;
use crate::directory::Directory;
use crate::journal::SqliteJournal;
use crate::pending::PendingConnections;
use crate::rate_limit::AddressLimiter;

const MILLIS_PER_HOUR: u64 = 60 * 60 * 1_000;
const UNUSED_SESSION_HOURS: u64 = 2;
const MAX_PENDING_PER_ADDRESS: usize = 50;
const MAX_PENDING_CONNECTIONS: usize = 1_000;
const MAX_FAILED_JOINS: usize = 10;
const FAILED_JOINS_WINDOW: Duration = Duration::from_secs(60);
const CREATED_SESSIONS_WINDOW: Duration = Duration::from_secs(60 * 60);

pub struct AppState {
    pub config: Config,
    pub journal: SqliteJournal,
    pub directory: Arc<Directory>,
    pub failed_joins: Mutex<AddressLimiter>,
    pub created_sessions: Mutex<AddressLimiter>,
    pub pending_connections: PendingConnections,
}

impl AppState {
    pub fn new(config: Config, journal: SqliteJournal) -> Self {
        Self {
            directory: Arc::new(Directory::new(config.max_active_sessions)),
            failed_joins: Mutex::new(AddressLimiter::new(MAX_FAILED_JOINS, FAILED_JOINS_WINDOW)),
            created_sessions: Mutex::new(AddressLimiter::new(
                config.max_sessions_per_address_hour,
                CREATED_SESSIONS_WINDOW,
            )),
            pending_connections: PendingConnections::new(
                MAX_PENDING_PER_ADDRESS,
                MAX_PENDING_CONNECTIONS,
            ),
            config,
            journal,
        }
    }

    pub fn actor_context(&self) -> ActorContext {
        ActorContext {
            journal: self.journal.clone(),
            directory: Arc::clone(&self.directory),
            expiry: ExpiryPolicy {
                inactive_millis: self.config.inactive_session_hours * MILLIS_PER_HOUR,
                unused_millis: UNUSED_SESSION_HOURS * MILLIS_PER_HOUR,
                closed_retention_millis: self.config.closed_session_retention_hours
                    * MILLIS_PER_HOUR,
            },
            max_devices: self.config.max_devices_per_session,
        }
    }

    pub fn is_allowed_origin(&self, origin: Option<&HeaderValue>) -> bool {
        origin
            .and_then(|origin| origin.to_str().ok())
            .is_some_and(|origin| {
                self.config
                    .allowed_origins
                    .iter()
                    .any(|allowed| allowed == origin.trim_end_matches('/'))
            })
    }
}
