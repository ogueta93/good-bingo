use serde::{Deserialize, Serialize};

use crate::access::{DeviceToken, GameCode, HostCode, LinkCode};

#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default, Serialize, Deserialize,
)]
#[serde(transparent)]
pub struct Timestamp(u64);

impl Timestamp {
    pub fn from_millis(millis: u64) -> Self {
        Self(millis)
    }

    pub fn millis(self) -> u64 {
        self.0
    }

    pub fn plus_seconds(self, seconds: u32) -> Self {
        Self(self.0 + u64::from(seconds) * 1_000)
    }

    pub fn plus_millis(self, millis: u64) -> Self {
        Self(self.0 + millis)
    }

    pub fn millis_since(self, earlier: Timestamp) -> u64 {
        self.0.saturating_sub(earlier.0)
    }
}

pub trait Clock {
    fn now(&self) -> Timestamp;
}

pub trait CodeGenerator {
    fn game_code(&mut self) -> GameCode;
    fn host_code(&mut self) -> HostCode;
    fn link_code(&mut self) -> LinkCode;
}

pub trait TokenGenerator {
    fn token(&mut self) -> DeviceToken;
}
