use std::net::{IpAddr, SocketAddr};
use std::path::PathBuf;
use std::str::FromStr;
use std::time::Duration;

use thiserror::Error;

use crate::record_cipher::RecordCipher;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
#[error("invalid value for {variable}: {message}")]
pub struct ConfigError {
    pub variable: &'static str,
    pub message: String,
}

/// How the server notices connections that died without closing.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Keepalive {
    pub heartbeat: Duration,
    pub max_silence: Duration,
    pub send_timeout: Duration,
}

impl Default for Keepalive {
    fn default() -> Self {
        Self {
            heartbeat: Duration::from_secs(25),
            max_silence: Duration::from_secs(60),
            send_timeout: Duration::from_secs(10),
        }
    }
}

#[derive(Debug, Clone)]
pub struct Config {
    pub bind_address: SocketAddr,
    pub database_path: PathBuf,
    pub storage_cipher: Option<RecordCipher>,
    pub allowed_origins: Vec<String>,
    pub inactive_session_hours: u64,
    pub closed_session_retention_hours: u64,
    pub max_active_sessions: usize,
    pub max_devices_per_session: usize,
    pub max_sessions_per_address_hour: usize,
    pub trust_proxy_headers: bool,
    pub keepalive: Keepalive,
}

impl Config {
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_lookup(|name| std::env::var(name).ok())
    }

    pub fn from_lookup(lookup: impl Fn(&str) -> Option<String>) -> Result<Self, ConfigError> {
        Ok(Self {
            bind_address: parse(&lookup, "BIND_ADDRESS", "127.0.0.1:8080")?,
            database_path: PathBuf::from(
                lookup("DATABASE_PATH").unwrap_or_else(|| "./data/bingo.sqlite".into()),
            ),
            storage_cipher: storage_cipher(&lookup)?,
            allowed_origins: origins(&lookup)?,
            inactive_session_hours: positive(&lookup, "INACTIVE_SESSION_HOURS", "6")?,
            closed_session_retention_hours: positive(
                &lookup,
                "CLOSED_SESSION_RETENTION_HOURS",
                "24",
            )?,
            max_active_sessions: positive(&lookup, "MAX_ACTIVE_SESSIONS", "100")?,
            max_devices_per_session: positive(&lookup, "MAX_DEVICES_PER_SESSION", "200")?,
            max_sessions_per_address_hour: positive(
                &lookup,
                "MAX_SESSIONS_PER_ADDRESS_HOUR",
                "20",
            )?,
            trust_proxy_headers: parse(&lookup, "TRUST_PROXY_HEADERS", "false")?,
            keepalive: Keepalive::default(),
        })
    }
}

fn parse<T: FromStr>(
    lookup: &impl Fn(&str) -> Option<String>,
    variable: &'static str,
    default: &str,
) -> Result<T, ConfigError>
where
    T::Err: std::fmt::Display,
{
    let value = lookup(variable).unwrap_or_else(|| default.to_owned());
    value.trim().parse().map_err(|error: T::Err| ConfigError {
        variable,
        message: format!("{value:?} ({error})"),
    })
}

fn positive<T: FromStr + PartialOrd + Default>(
    lookup: &impl Fn(&str) -> Option<String>,
    variable: &'static str,
    default: &str,
) -> Result<T, ConfigError>
where
    T::Err: std::fmt::Display,
{
    let value: T = parse(lookup, variable, default)?;
    if value <= T::default() {
        return Err(ConfigError {
            variable,
            message: "must be greater than zero".into(),
        });
    }
    Ok(value)
}

fn origins(lookup: &impl Fn(&str) -> Option<String>) -> Result<Vec<String>, ConfigError> {
    let raw = lookup("ALLOWED_ORIGINS").unwrap_or_else(|| "http://localhost:7069".into());
    let origins: Vec<String> = raw
        .split(',')
        .map(|origin| origin.trim().trim_end_matches('/').to_owned())
        .filter(|origin| !origin.is_empty())
        .collect();
    let invalid = origins
        .iter()
        .find(|origin| !(origin.starts_with("http://") || origin.starts_with("https://")));
    let allow_insecure: bool = parse(lookup, "ALLOW_INSECURE_HTTP", "false")?;
    let insecure = origins
        .iter()
        .find(|origin| !allow_insecure && is_insecure(origin));
    match (origins.is_empty(), invalid.or(insecure)) {
        (true, _) => Err(ConfigError {
            variable: "ALLOWED_ORIGINS",
            message: "at least one origin is required".into(),
        }),
        (_, Some(origin)) if insecure == Some(origin) => Err(ConfigError {
            variable: "ALLOWED_ORIGINS",
            message: format!(
                "{origin:?} is not encrypted; use https://, or set ALLOW_INSECURE_HTTP=true on a private network"
            ),
        }),
        (_, Some(origin)) => Err(ConfigError {
            variable: "ALLOWED_ORIGINS",
            message: format!("{origin:?} must start with http:// or https://"),
        }),
        _ => Ok(origins),
    }
}

fn is_insecure(origin: &str) -> bool {
    origin
        .strip_prefix("http://")
        .is_some_and(|authority| !is_same_machine(authority))
}

fn is_same_machine(authority: &str) -> bool {
    let host = match authority.rsplit_once(':') {
        Some((host, port)) if port.bytes().all(|byte| byte.is_ascii_digit()) => host,
        _ => authority,
    };
    let address = host.trim_start_matches('[').trim_end_matches(']');
    host.eq_ignore_ascii_case("localhost")
        || address
            .parse::<IpAddr>()
            .is_ok_and(|address| address.is_loopback())
}

fn storage_cipher(
    lookup: &impl Fn(&str) -> Option<String>,
) -> Result<Option<RecordCipher>, ConfigError> {
    lookup("STORAGE_KEY")
        .filter(|key| !key.is_empty())
        .map(|key| {
            RecordCipher::from_key(&key).map_err(|message| ConfigError {
                variable: "STORAGE_KEY",
                message,
            })
        })
        .transpose()
}

#[cfg(test)]
mod tests;
