mod commands;
mod errors;
mod events;
mod http;
mod messages;
mod views;

pub use commands::{Command, Figure, Layout};
pub use errors::ErrorCode;
pub use events::{Event, HostChange};
pub use http::{
    CreateSessionRequest, CreateSessionResponse, ErrorBody, JoinRequest, JoinResponse, JoinRole,
};
pub use messages::{ClientMessage, ServerMessage};
pub use views::{
    AutoDrawView, AwardFigureView, AwardKind, AwardView, BestCardView, CardOrigin, CardStatsView,
    CardStyle, CardView, ClaimStatus, ClaimView, ConfigView, Currency, FigureLeaderView, GalaView,
    GameBallsView, GamePhase, GameView, HeldCardView, HostView, LinkCodeView, OwnCardView,
    PayoutView, PlayerProbability, PlayerProgressView, PlayerStatsView, PlayerSummary,
    PodiumPlaceView, ProbabilitiesView, ProgressView, PublicView, SessionView, SettlementView,
    StatsView, ViewRole,
};

pub const PROTOCOL_VERSION: u32 = 11;

/// Time from a ball being drawn until every screen shows it; the automatic interval starts then.
pub const BALL_SHOWN_MS: u64 = 2_150;
