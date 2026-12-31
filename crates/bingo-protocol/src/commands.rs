use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::views::{CardStyle, Currency};

pub type Layout = Vec<Vec<Option<u8>>>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum Figure {
    Line,
    Bingo,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum Command {
    ChangeConfiguration {
        price_cents: u32,
        line_percentage: u8,
        bingo_percentage: u8,
        #[serde(default)]
        currency: Currency,
        #[serde(default)]
        rounding: bool,
    },
    SetExtraPot {
        amount_cents: u32,
    },
    AddSeries {
        count: u32,
    },
    RegisterPhysicalCard {
        player: u32,
        layout: Layout,
    },
    ReleasePaperCard {
        card: u32,
    },
    AddPlayer {
        nickname: String,
    },
    RenamePlayer {
        player: u32,
        nickname: String,
    },
    SetCardStyle {
        player: u32,
        style: CardStyle,
    },
    SetResting {
        player: u32,
        resting: bool,
    },
    RemovePlayer {
        player: u32,
    },
    ReleaseRestingCards {
        player: u32,
    },
    SetPaid {
        player: u32,
        paid: bool,
    },
    GenerateLinkCode {
        player: u32,
    },
    CorrectWinners {
        line: Vec<u32>,
        bingo: Vec<u32>,
    },
    StartDrawing,
    DrawBall,
    SetAutoDraw {
        interval_seconds: Option<u32>,
    },
    SetPlayerStage {
        visible: bool,
    },
    Pause,
    Resume,
    Claim {
        card: u32,
        figure: Figure,
    },
    RejectClaim {
        claim: u32,
    },
    Resolve {
        figure: Figure,
        claims: Vec<u32>,
    },
    OpenNextGame,
    AbortGame,
    CloseSession,
    CloseSessionWithGala,
    RegenerateHostCode,
    ReserveCard {
        card: u32,
    },
    QuickPick {
        player: Option<u32>,
        count: u32,
    },
    ReleaseCard {
        card: u32,
    },
    Mark {
        card: u32,
        number: u8,
    },
    Unmark {
        card: u32,
        number: u8,
    },
}
