use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::commands::{Figure, Layout};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum ViewRole {
    Display,
    Host,
    Player,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct SessionView {
    pub role: ViewRole,
    pub me: Option<u32>,
    pub public: PublicView,
    pub own_cards: Vec<OwnCardView>,
    pub host: Option<HostView>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PublicView {
    pub game_code: String,
    pub closed: bool,
    pub config: ConfigView,
    pub game: GameView,
    pub auto_draw: AutoDrawView,
    pub player_stage_visible: bool,
    pub players: Vec<PlayerSummary>,
    pub available_cards: Vec<CardView>,
    pub probabilities: Option<ProbabilitiesView>,
    pub stats: StatsView,
    pub gala: Option<GalaView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ConfigView {
    pub price_cents: u32,
    pub line_percentage: u8,
    pub bingo_percentage: u8,
    pub currency: Currency,
    pub rounding: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum Currency {
    #[default]
    Eur,
    Usd,
    Gbp,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum GamePhase {
    CardSelection,
    Drawing,
    Paused,
    Finished,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct GameView {
    pub number: u32,
    pub phase: GamePhase,
    pub prize_pool_cents: u32,
    pub extra_pot_cents: u32,
    pub drawn: Vec<u8>,
    pub line_open: bool,
    pub bingo_open: bool,
    pub claims: Vec<ClaimView>,
    pub settlement: Option<SettlementView>,
    pub winning_cards: Vec<CardView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct AutoDrawView {
    pub interval_seconds: Option<u32>,
    #[ts(type = "number | null")]
    pub next_draw_at: Option<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PlayerSummary {
    pub id: u32,
    pub nickname: String,
    pub cards: u32,
    pub connected: bool,
    pub resting: bool,
    pub paid: bool,
    pub linked: bool,
    pub progress: ProgressView,
    pub card_style: CardStyle,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum CardStyle {
    NeonSign,
    Marquee,
    SlotMachine,
    Arcade,
    DeckOfCards,
    VipTicket,
    Synthwave,
    LuckyTable,
    VipJewel,
    Roulette,
    Jukebox,
    Cabaret,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ProgressView {
    pub line: u8,
    pub bingo: u8,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PlayerProgressView {
    pub player: u32,
    pub progress: ProgressView,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct CardView {
    pub id: u32,
    pub series: Option<u32>,
    pub layout: Layout,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum CardOrigin {
    Pool,
    Paper,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct OwnCardView {
    pub id: u32,
    pub origin: CardOrigin,
    pub on_paper: bool,
    pub series: Option<u32>,
    pub layout: Layout,
    pub marks: Vec<u8>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct HeldCardView {
    pub player: u32,
    pub card: OwnCardView,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct HostView {
    pub host_code: String,
    pub held_cards: Vec<HeldCardView>,
    pub suggested_line: Vec<u32>,
    pub suggested_bingo: Vec<u32>,
    pub link_codes: Vec<LinkCodeView>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct LinkCodeView {
    pub player: u32,
    pub code: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum ClaimStatus {
    Pending,
    Rejected,
    Won,
    Discarded,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ClaimView {
    pub id: u32,
    pub card: u32,
    pub player: u32,
    pub figure: Figure,
    pub position: u8,
    /// Absent while the claim waits, except for host controllers.
    pub correct: Option<bool>,
    pub status: ClaimStatus,
    pub marks: Vec<u8>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PayoutView {
    pub card: u32,
    pub player: u32,
    pub figure: Figure,
    pub amount_cents: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct SettlementView {
    pub pool_cents: u32,
    pub payouts: Vec<PayoutView>,
    pub host_share_cents: u32,
    pub carry_over_cents: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PlayerProbability {
    pub player: u32,
    pub percent: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ProbabilitiesView {
    pub line: Option<Vec<PlayerProbability>>,
    pub bingo: Vec<PlayerProbability>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct CardStatsView {
    pub card: u32,
    pub games_played: u32,
    pub lines_won: u32,
    pub bingos_won: u32,
    pub total_won_cents: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PlayerStatsView {
    pub player: u32,
    pub nickname: String,
    pub left: bool,
    pub games_played: u32,
    pub cards_played: u32,
    pub total_spent_cents: u32,
    pub lines_won: u32,
    pub bingos_won: u32,
    pub total_won_cents: u32,
    pub net_balance_cents: i32,
    pub position: u32,
    pub biggest_prize_cents: Option<u32>,
    pub best_card: Option<BestCardView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct BestCardView {
    pub card: u32,
    pub won_cents: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct GameBallsView {
    pub game: u32,
    pub balls: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct FigureLeaderView {
    pub player: u32,
    pub count: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct StatsView {
    pub games_played: u32,
    pub total_pools_cents: u32,
    pub total_prizes_cents: u32,
    pub host_share_cents: u32,
    pub card_ranking: Vec<CardStatsView>,
    pub player_ranking: Vec<PlayerStatsView>,
    pub biggest_pool_cents: u32,
    pub average_pool_cents: u32,
    pub fastest_game: Option<GameBallsView>,
    pub slowest_game: Option<GameBallsView>,
    pub average_line_balls_tenths: Option<u32>,
    pub average_bingo_balls_tenths: Option<u32>,
    /// How many times each number was drawn; index 0 is number 1.
    pub number_draws: Vec<u32>,
    pub line_leader: Option<FigureLeaderView>,
    pub bingo_leader: Option<FigureLeaderView>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct GalaView {
    pub awards: Vec<AwardView>,
    pub podium: Vec<PodiumPlaceView>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct AwardView {
    pub kind: AwardKind,
    pub winners: Vec<u32>,
    pub figure: AwardFigureView,
    pub card: Option<CardView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum AwardKind {
    PencilSharpener,
    CardRoyalty,
    Patron,
    Charity,
    Octopus,
    Sniper,
    LoyalJinx,
    Speedy,
    Patience,
    OfficialJinx,
    HotStreak,
    SharingIsCaring,
    Gambler,
    Scrooge,
    PotHunter,
    CursedCard,
    Pinocchio,
    Myopic,
    Siesta,
    Indecisive,
    CoffeeBreak,
    NervousFinger,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum AwardFigureView {
    Count { count: u32 },
    Amount { cents: u32 },
    Balls { balls: u32 },
    Times { tenths: u32 },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct PodiumPlaceView {
    pub player: u32,
    pub won_cents: u32,
}
