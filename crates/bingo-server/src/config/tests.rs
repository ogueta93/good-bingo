use std::collections::HashMap;

use super::*;

fn parse(variables: &[(&str, &str)]) -> Result<Config, ConfigError> {
    let variables: HashMap<String, String> = variables
        .iter()
        .map(|(name, value)| (name.to_string(), value.to_string()))
        .collect();
    Config::from_lookup(|name| variables.get(name).cloned())
}

#[test]
fn defaults_apply_without_variables() {
    let config = parse(&[]).unwrap();
    assert_eq!(config.bind_address, "127.0.0.1:8080".parse().unwrap());
    assert_eq!(config.database_path, PathBuf::from("./data/bingo.sqlite"));
    assert_eq!(config.allowed_origins, vec!["http://localhost:7069"]);
    assert_eq!(config.inactive_session_hours, 6);
    assert_eq!(config.closed_session_retention_hours, 24);
    assert_eq!(config.max_active_sessions, 100);
    assert_eq!(config.max_devices_per_session, 200);
    assert!(!config.trust_proxy_headers);
    assert_eq!(config.max_sessions_per_address_hour, 20);
    assert!(config.storage_cipher.is_none());
}

#[test]
fn every_variable_is_read() {
    let config = parse(&[
        ("BIND_ADDRESS", "127.0.0.1:9000"),
        ("DATABASE_PATH", "/data/bingo.sqlite"),
        (
            "ALLOWED_ORIGINS",
            "https://a.github.io/, http://localhost:7069",
        ),
        ("INACTIVE_SESSION_HOURS", "2"),
        ("CLOSED_SESSION_RETENTION_HOURS", "48"),
        ("MAX_ACTIVE_SESSIONS", "5"),
        ("MAX_DEVICES_PER_SESSION", "30"),
        ("TRUST_PROXY_HEADERS", "true"),
    ])
    .unwrap();
    assert_eq!(config.bind_address, "127.0.0.1:9000".parse().unwrap());
    assert_eq!(config.database_path, PathBuf::from("/data/bingo.sqlite"));
    assert_eq!(
        config.allowed_origins,
        vec!["https://a.github.io", "http://localhost:7069"]
    );
    assert_eq!(config.inactive_session_hours, 2);
    assert_eq!(config.closed_session_retention_hours, 48);
    assert_eq!(config.max_active_sessions, 5);
    assert_eq!(config.max_devices_per_session, 30);
    assert!(config.trust_proxy_headers);
}

#[test]
fn invalid_values_name_the_variable() {
    let cases = [
        ("BIND_ADDRESS", "localhost"),
        ("INACTIVE_SESSION_HOURS", "six"),
        ("INACTIVE_SESSION_HOURS", "0"),
        ("CLOSED_SESSION_RETENTION_HOURS", "-1"),
        ("MAX_ACTIVE_SESSIONS", "0"),
        ("MAX_DEVICES_PER_SESSION", "many"),
        ("TRUST_PROXY_HEADERS", "yes"),
        ("ALLOWED_ORIGINS", " , "),
        ("ALLOWED_ORIGINS", "github.io"),
    ];
    for (variable, value) in cases {
        let error = parse(&[(variable, value)]).unwrap_err();
        assert_eq!(error.variable, variable, "{variable}={value}");
        assert!(error.to_string().contains(variable));
    }
}

#[test]
fn unencrypted_origins_are_refused_unless_they_are_this_machine() {
    for origin in [
        "http://bingo.example.com",
        "http://192.168.1.20:7069",
        "http://localhost.example.com",
        "http://127.0.0.1.example.com",
        "https://user.github.io,http://user.github.io",
    ] {
        let error = parse(&[("ALLOWED_ORIGINS", origin)]).unwrap_err();
        assert_eq!(error.variable, "ALLOWED_ORIGINS", "{origin}");
        assert!(error.to_string().contains("https://"), "{origin}");
        let allowed = parse(&[("ALLOWED_ORIGINS", origin), ("ALLOW_INSECURE_HTTP", "true")]);
        assert!(allowed.is_ok(), "{origin}");
    }
    for origin in [
        "https://user.github.io",
        "http://localhost:7069",
        "http://localhost",
        "http://127.0.0.1:7069",
        "http://[::1]:7069",
        "http://[::1]",
    ] {
        assert!(parse(&[("ALLOWED_ORIGINS", origin)]).is_ok(), "{origin}");
    }
}

#[test]
fn a_storage_key_must_be_long_enough() {
    let error = parse(&[("STORAGE_KEY", "short")]).unwrap_err();
    assert_eq!(error.variable, "STORAGE_KEY");
    assert!(!error.to_string().contains("short\""));
    assert!(
        parse(&[("STORAGE_KEY", &"k".repeat(32))])
            .unwrap()
            .storage_cipher
            .is_some()
    );
}
