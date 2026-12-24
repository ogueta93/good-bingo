use bingo_protocol::{Command, Currency};
use serde::{Deserialize, Serialize};

use crate::access::{GameCode, HostCode, LinkCode, TokenHash};
use crate::ports::Timestamp;

pub const JOURNAL_VERSION: u32 = 10;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JournalRecord {
    pub version: u32,
    pub at: Timestamp,
    pub command: RecordedCommand,
    pub random: Vec<u32>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum RecordedCommand {
    Create {
        price_cents: u32,
        line_percentage: u8,
        bingo_percentage: u8,
        series: u32,
        #[serde(default)]
        currency: Currency,
        #[serde(default)]
        rounding: bool,
        game_code: GameCode,
        host_code: HostCode,
        host_token: TokenHash,
    },
    Join {
        token: TokenHash,
        role: RecordedRole,
    },
    Device {
        token: TokenHash,
        command: Command,
    },
    RegenerateHostCode {
        token: TokenHash,
        host_code: HostCode,
    },
    GenerateLinkCode {
        token: TokenHash,
        player: u32,
        code: LinkCode,
    },
    ClaimPausingAutoDraw {
        token: TokenHash,
        command: Command,
    },
    AutoDrawTick,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum RecordedRole {
    Display,
    Host,
    Player { nickname: String },
    Linked { player: u32, code: LinkCode },
}

#[cfg(test)]
mod tests;
