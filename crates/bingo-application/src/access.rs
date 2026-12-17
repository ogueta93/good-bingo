use std::fmt;

use bingo_domain::{PlayerId, RandomSource};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::errors::AppError;

pub const CODE_ALPHABET: &[u8] = b"ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const GAME_CODE_LENGTH: usize = 6;
const HOST_CODE_LENGTH: usize = 12;
const HOST_CODE_MIN_LENGTH: usize = 10;
const TOKEN_BYTES: usize = 16;
const MAX_TOKEN_LENGTH: usize = 128;
const LINK_CODE_LENGTH: usize = 8;

#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(transparent)]
pub struct GameCode(String);

impl GameCode {
    pub fn parse(input: &str) -> Result<Self, AppError> {
        normalize_code(input)
            .filter(|code| code.len() == GAME_CODE_LENGTH)
            .map(Self)
            .ok_or(AppError::InvalidCode)
    }

    pub fn random<R: RandomSource + ?Sized>(random: &mut R) -> Self {
        Self(random_code(GAME_CODE_LENGTH, random))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for GameCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct HostCode(String);

impl HostCode {
    pub fn parse(input: &str) -> Result<Self, AppError> {
        normalize_code(input)
            .filter(|code| code.len() >= HOST_CODE_MIN_LENGTH)
            .map(Self)
            .ok_or(AppError::InvalidCode)
    }

    pub fn random<R: RandomSource + ?Sized>(random: &mut R) -> Self {
        Self(random_code(HOST_CODE_LENGTH, random))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for HostCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("HostCode(<redacted>)")
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct DeviceToken(String);

impl DeviceToken {
    pub fn parse(input: &str) -> Result<Self, AppError> {
        if input.is_empty() || input.len() > MAX_TOKEN_LENGTH {
            return Err(AppError::InvalidToken);
        }
        Ok(Self(input.to_owned()))
    }

    pub fn random<R: RandomSource + ?Sized>(random: &mut R) -> Self {
        let hex: String = (0..TOKEN_BYTES)
            .map(|_| format!("{:02x}", random.next_below(256)))
            .collect();
        Self(hex)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }

    pub fn hash(&self) -> TokenHash {
        let digest = Sha256::digest(self.0.as_bytes());
        TokenHash(digest.iter().map(|byte| format!("{byte:02x}")).collect())
    }
}

impl fmt::Debug for DeviceToken {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("DeviceToken(<redacted>)")
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(transparent)]
pub struct TokenHash(String);

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct LinkCode(String);

impl LinkCode {
    pub fn parse(input: &str) -> Result<Self, AppError> {
        normalize_code(input)
            .filter(|code| code.len() == LINK_CODE_LENGTH)
            .map(Self)
            .ok_or(AppError::InvalidCode)
    }

    pub fn random<R: RandomSource + ?Sized>(random: &mut R) -> Self {
        Self(random_code(LINK_CODE_LENGTH, random))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for LinkCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("LinkCode(<redacted>)")
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Role {
    Display,
    Host,
    Player(PlayerId),
}

fn normalize_code(input: &str) -> Option<String> {
    let code = input.trim().to_ascii_uppercase();
    code.bytes()
        .all(|byte| CODE_ALPHABET.contains(&byte))
        .then_some(code)
}

fn random_code<R: RandomSource + ?Sized>(length: usize, random: &mut R) -> String {
    (0..length)
        .map(|_| char::from(CODE_ALPHABET[random.next_below(CODE_ALPHABET.len())]))
        .collect()
}

#[cfg(test)]
mod tests;
