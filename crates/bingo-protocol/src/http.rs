use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::errors::ErrorCode;
use crate::views::Currency;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct CreateSessionRequest {
    pub price_cents: u32,
    pub line_percentage: u8,
    pub bingo_percentage: u8,
    pub series: u32,
    #[serde(default)]
    pub currency: Currency,
    #[serde(default)]
    pub rounding: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct CreateSessionResponse {
    pub game_code: String,
    pub host_code: String,
    pub token: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub enum JoinRole {
    Display,
    Host,
    Player,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct JoinRequest {
    pub code: String,
    pub role: JoinRole,
    pub nickname: Option<String>,
    pub host_code: Option<String>,
    pub link_code: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct JoinResponse {
    pub token: String,
    pub role: JoinRole,
    pub player: Option<u32>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ErrorBody {
    pub code: ErrorCode,
    pub message: String,
}
