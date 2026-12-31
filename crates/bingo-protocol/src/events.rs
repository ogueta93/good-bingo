use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::commands::Figure;
use crate::views::{
    AutoDrawView, CardStyle, CardView, ClaimView, ConfigView, GalaView, HeldCardView, LinkCodeView,
    OwnCardView, PlayerProgressView, PlayerSummary, SettlementView, StatsView,
};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum Event {
    PlayerJoined {
        player: PlayerSummary,
    },
    PlayerConnection {
        player: u32,
        connected: bool,
    },
    ConfigurationChanged {
        config: ConfigView,
    },
    CardsAvailable {
        cards: Vec<CardView>,
    },
    CardsUnavailable {
        cards: Vec<u32>,
    },
    PlayerCardCount {
        player: u32,
        cards: u32,
    },
    OwnCardAdded {
        card: OwnCardView,
    },
    OwnCardRemoved {
        card: u32,
    },
    HeldCardAdded {
        held: HeldCardView,
    },
    HeldCardRemoved {
        card: u32,
    },
    DrawingStarted {
        game: u32,
        prize_pool_cents: u32,
    },
    BallDrawn {
        number: u8,
        position: u8,
        progress: Vec<PlayerProgressView>,
    },
    GamePaused,
    GameResumed,
    NumberMarked {
        card: u32,
        number: u8,
    },
    NumberUnmarked {
        card: u32,
        number: u8,
    },
    ClaimSubmitted {
        claim: ClaimView,
    },
    ClaimRejected {
        claim: ClaimView,
    },
    SuggestedWinners {
        figure: Figure,
        claims: Vec<u32>,
    },
    FigureResolved {
        figure: Figure,
        claims: Vec<ClaimView>,
        winning_cards: Vec<CardView>,
    },
    GameFinished {
        settlement: SettlementView,
        stats: StatsView,
    },
    NextGameOpened {
        game: u32,
    },
    GameAborted {
        game: u32,
    },
    SessionClosed {
        gala: Option<GalaView>,
    },
    AutoDrawChanged {
        auto_draw: AutoDrawView,
    },
    PlayerStageChanged {
        visible: bool,
    },
    HostCodeChanged {
        host_code: String,
    },
    PlayerRenamed {
        player: u32,
        nickname: String,
    },
    CardStyleChanged {
        player: u32,
        style: CardStyle,
    },
    PlayerRestingChanged {
        player: u32,
        resting: bool,
    },
    PlayerLeft {
        player: u32,
    },
    PlayerExpelled {
        nickname: String,
    },
    ExtraPotChanged {
        amount_cents: u32,
    },
    PlayerPaidChanged {
        player: u32,
        paid: bool,
    },
    LinkCodeGenerated {
        link: LinkCodeView,
    },
    PlayerLinked {
        player: u32,
    },
    GameCorrected {
        settlement: SettlementView,
        stats: StatsView,
        winning_cards: Vec<CardView>,
    },
    ChangedByHost {
        change: HostChange,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum HostChange {
    Renamed { nickname: String },
    Resting { resting: bool },
    Paid { paid: bool },
    CardsAdded { cards: Vec<u32> },
    CardsReleased { cards: Vec<u32> },
}
