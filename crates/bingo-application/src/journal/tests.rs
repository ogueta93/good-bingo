use bingo_protocol::{Command, Currency};

use super::*;
use crate::access::DeviceToken;

fn token() -> TokenHash {
    DeviceToken::parse("token").unwrap().hash()
}

fn records() -> Vec<JournalRecord> {
    let record = |command| JournalRecord {
        version: JOURNAL_VERSION,
        at: Timestamp::from_millis(42),
        command,
        random: vec![3, 1, 4],
    };
    vec![
        record(RecordedCommand::Create {
            price_cents: 150,
            line_percentage: 30,
            bingo_percentage: 60,
            series: 2,
            currency: Currency::Gbp,
            rounding: true,
            game_code: GameCode::parse("K7MP2Q").unwrap(),
            host_code: HostCode::parse("ABCDEFGHJKMN").unwrap(),
            host_token: token(),
        }),
        record(RecordedCommand::Join {
            token: token(),
            role: RecordedRole::Player {
                nickname: "Diego".into(),
            },
        }),
        record(RecordedCommand::Device {
            token: token(),
            command: Command::Mark {
                card: 3,
                number: 45,
            },
        }),
        record(RecordedCommand::RegenerateHostCode {
            token: token(),
            host_code: HostCode::parse("NMKJHGFEDCBA").unwrap(),
        }),
        record(RecordedCommand::AutoDrawTick),
    ]
}

#[test]
fn every_record_survives_a_json_round_trip() {
    for record in records() {
        let json = serde_json::to_string(&record).unwrap();
        let back: JournalRecord = serde_json::from_str(&json).unwrap();
        assert_eq!(back, record);
    }
}

#[test]
fn records_use_a_tagged_camel_case_format_with_version() {
    let json = serde_json::to_value(&records()[0]).unwrap();
    assert_eq!(json["version"], JOURNAL_VERSION);
    assert_eq!(json["at"], 42);
    assert_eq!(json["command"]["type"], "create");
    assert_eq!(json["command"]["priceCents"], 150);
    assert_eq!(json["command"]["gameCode"], "K7MP2Q");
    assert_eq!(json["random"], serde_json::json!([3, 1, 4]));
}

#[test]
fn records_store_token_hashes_instead_of_tokens() {
    let json = serde_json::to_string(&records()[1]).unwrap();
    assert!(!json.contains("\"token\":\"token\""));
    assert!(json.contains(&serde_json::to_string(&token()).unwrap()));
}
