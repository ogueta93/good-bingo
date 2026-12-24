use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::commands::Command;
use crate::errors::ErrorCode;
use crate::events::Event;
use crate::views::{ProbabilitiesView, SessionView};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ClientMessage {
    Hello {
        protocol_version: u32,
        token: String,
    },
    Command {
        request_id: u32,
        command: Command,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ServerMessage {
    Snapshot {
        view: Box<SessionView>,
    },
    Event {
        event: Event,
    },
    Probabilities {
        game: u32,
        after_ball: u8,
        probabilities: ProbabilitiesView,
    },
    Heartbeat,
    Accepted {
        request_id: u32,
    },
    Rejected {
        request_id: Option<u32>,
        code: ErrorCode,
        message: String,
    },
}
