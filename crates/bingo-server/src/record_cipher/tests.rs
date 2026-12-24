use super::*;

const KEY: &str = "0123456789abcdef0123456789abcdef";
const RECORD: &str = r#"{"hostCode":"ABCDEFGHJKMN"}"#;

fn cipher(key: &str) -> RecordCipher {
    RecordCipher::from_key(key).unwrap()
}

fn code(text: &str) -> GameCode {
    GameCode::parse(text).unwrap()
}

#[test]
fn only_the_same_key_opens_a_record() {
    let sealed = cipher(KEY).seal(&code("AAAAAA"), 3, RECORD).unwrap();
    assert!(is_sealed(&sealed));
    assert!(!sealed.contains("ABCDEFGHJKMN"));
    assert_eq!(
        cipher(KEY).open(&code("AAAAAA"), 3, &sealed).as_deref(),
        Some(RECORD)
    );
    let other = cipher("another key that is long enough to use");
    assert_eq!(other.open(&code("AAAAAA"), 3, &sealed), None);
}

#[test]
fn a_record_opens_only_in_its_own_place() {
    let sealed = cipher(KEY).seal(&code("AAAAAA"), 3, RECORD).unwrap();
    assert_eq!(cipher(KEY).open(&code("AAAAAA"), 4, &sealed), None);
    assert_eq!(cipher(KEY).open(&code("BBBBBB"), 3, &sealed), None);
}

#[test]
fn altered_or_truncated_records_do_not_open() {
    let sealed = cipher(KEY).seal(&code("AAAAAA"), 0, RECORD).unwrap();
    let last = if sealed.ends_with('A') { 'B' } else { 'A' };
    let altered = format!("{}{last}{}", &sealed[..40], &sealed[41..]);
    for broken in [altered.as_str(), &sealed[..20], "sealed1:", "plain"] {
        if broken != sealed {
            assert_eq!(cipher(KEY).open(&code("AAAAAA"), 0, broken), None);
        }
    }
}

#[test]
fn the_same_record_never_looks_the_same() {
    let seal = || cipher(KEY).seal(&code("AAAAAA"), 0, RECORD);
    assert_ne!(seal(), seal());
}

#[test]
fn short_keys_are_refused_and_keys_stay_out_of_logs() {
    assert!(RecordCipher::from_key("short").is_err());
    assert!(!format!("{:?}", cipher(KEY)).contains(KEY));
}
