use serde::{Deserialize, Serialize};
use ts_rs::TS;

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
    },
    AddSeries {
        count: u32,
    },
    RegisterPhysicalCard {
        player: u32,
        layout: Layout,
    },
    ReleasePhysicalCard {
        card: u32,
    },
    StartDrawing,
    DrawBall,
    SetAutoDraw {
        interval_seconds: Option<u32>,
    },
    Pause,
    Resume,
    Claim {
        card: u32,
        figure: Figure,
    },
    Resolve {
        figure: Figure,
        claims: Vec<u32>,
    },
    OpenNextGame,
    CloseSession,
    RegenerateHostCode,
    ReserveCard {
        card: u32,
    },
    QuickPick {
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
