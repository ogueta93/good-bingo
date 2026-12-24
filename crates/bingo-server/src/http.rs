use std::net::{IpAddr, SocketAddr};
use std::sync::Arc;
use std::time::Instant;

use axum::Json;
use axum::extract::{ConnectInfo, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use bingo_application::{AppError, GameCode, SessionService};
use bingo_protocol::{
    CreateSessionRequest, CreateSessionResponse, ErrorBody, ErrorCode, JoinRequest, JoinResponse,
};

use crate::actor;
use crate::adapters::{SystemClock, SystemRandom};
use crate::state::AppState;
use bingo_application::{Clock, CodeGenerator, TokenGenerator};

pub struct ApiError {
    code: ErrorCode,
    message: String,
}

impl ApiError {
    fn rate_limited(message: &str) -> Self {
        Self {
            code: ErrorCode::RateLimited,
            message: message.into(),
        }
    }
}

impl From<AppError> for ApiError {
    fn from(error: AppError) -> Self {
        Self {
            code: error.code(),
            message: error.to_string(),
        }
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let body = ErrorBody {
            code: self.code,
            message: self.message,
        };
        (status_of(self.code), Json(body)).into_response()
    }
}

fn status_of(code: ErrorCode) -> StatusCode {
    match code {
        ErrorCode::InvalidCode => StatusCode::NOT_FOUND,
        ErrorCode::InvalidToken | ErrorCode::Unauthenticated | ErrorCode::TokenRevoked => {
            StatusCode::UNAUTHORIZED
        }
        ErrorCode::Forbidden => StatusCode::FORBIDDEN,
        ErrorCode::NicknameTaken => StatusCode::CONFLICT,
        ErrorCode::RateLimited => StatusCode::TOO_MANY_REQUESTS,
        ErrorCode::ServerFull | ErrorCode::SessionFull => StatusCode::SERVICE_UNAVAILABLE,
        ErrorCode::StorageError | ErrorCode::InternalError => StatusCode::INTERNAL_SERVER_ERROR,
        _ => StatusCode::BAD_REQUEST,
    }
}

pub async fn create_session(
    State(state): State<Arc<AppState>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(request): Json<CreateSessionRequest>,
) -> Result<Json<CreateSessionResponse>, ApiError> {
    let address = client_address(&headers, peer, state.config.trust_proxy_headers);
    if !state
        .created_sessions
        .lock()
        .await
        .try_acquire(address, Instant::now())
    {
        return Err(ApiError::rate_limited(
            "too many sessions created, try again later",
        ));
    }
    state.directory.make_room().await;
    let mut random = SystemRandom::new();
    let mut directory = state.directory.lock().await;
    directory.registry.ensure_capacity()?;
    let game_code = directory.registry.unused_code(&mut random);
    let host_code = random.host_code();
    let host_token = random.token();
    let (service, record) = SessionService::create(
        &request,
        game_code.clone(),
        host_code.clone(),
        &host_token,
        &mut random,
        SystemClock.now(),
    )?;
    state
        .journal
        .create(&game_code, &record)
        .await
        .map_err(|error| {
            tracing::error!(%error, "could not store a new session");
            AppError::Storage
        })?;
    let handle = actor::spawn(service, state.actor_context());
    directory.insert(game_code.clone(), [host_token.hash()], handle);
    tracing::info!(game = %game_code.as_str(), "session created");
    Ok(Json(CreateSessionResponse {
        game_code: game_code.as_str().to_owned(),
        host_code: host_code.as_str().to_owned(),
        token: host_token.as_str().to_owned(),
    }))
}

pub async fn join_session(
    State(state): State<Arc<AppState>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(request): Json<JoinRequest>,
) -> Result<Json<JoinResponse>, ApiError> {
    let address = client_address(&headers, peer, state.config.trust_proxy_headers);
    if state
        .failed_joins
        .lock()
        .await
        .is_limited(address, Instant::now())
    {
        return Err(ApiError::rate_limited(
            "too many failed join attempts, try again later",
        ));
    }
    let result = join(&state, request).await;
    if matches!(result, Err(AppError::InvalidCode)) {
        state
            .failed_joins
            .lock()
            .await
            .record(address, Instant::now());
    }
    result.map(Json).map_err(ApiError::from)
}

async fn join(state: &AppState, request: JoinRequest) -> Result<JoinResponse, AppError> {
    let code = GameCode::parse(&request.code)?;
    let handle = state
        .directory
        .by_code(&code)
        .await
        .ok_or(AppError::InvalidCode)?;
    let role = request.role;
    let joined = handle.join(request).await?;
    Ok(JoinResponse {
        token: joined.token.as_str().to_owned(),
        role,
        player: joined.outcome.player.map(|player| player.value()),
    })
}

pub async fn health(State(state): State<Arc<AppState>>) -> StatusCode {
    match state.journal.ping().await {
        Ok(()) => StatusCode::OK,
        Err(error) => {
            tracing::error!(%error, "health check failed");
            StatusCode::SERVICE_UNAVAILABLE
        }
    }
}

/// The last forwarded address is the one the trusted proxy added; the client can fake any before it.
pub fn client_address(headers: &HeaderMap, peer: SocketAddr, trust_proxy: bool) -> IpAddr {
    let forwarded = || {
        headers
            .get_all("x-forwarded-for")
            .iter()
            .next_back()?
            .to_str()
            .ok()?
            .rsplit(',')
            .next()?
            .trim()
            .parse()
            .ok()
    };
    trust_proxy.then(forwarded).flatten().unwrap_or(peer.ip())
}
