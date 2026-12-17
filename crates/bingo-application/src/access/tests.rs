use bingo_domain::RandomSource;

use super::*;

struct Sequence(usize);

impl RandomSource for Sequence {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 += 7;
        self.0 % upper
    }
}

#[test]
fn game_codes_have_six_unambiguous_characters() {
    let mut random = Sequence(0);
    for _ in 0..200 {
        let code = GameCode::random(&mut random);
        assert_eq!(code.as_str().len(), 6);
        assert!(!code.as_str().contains(['0', 'O', '1', 'I', 'L']));
    }
}

#[test]
fn game_codes_are_parsed_regardless_of_case_and_spaces() {
    assert_eq!(GameCode::parse(" k7mp2q ").unwrap().as_str(), "K7MP2Q");
}

#[test]
fn malformed_game_codes_are_invalid_codes() {
    for input in ["", "K7MP2", "K7MP2QX", "K7MP2O", "K7-P2Q"] {
        assert_eq!(
            GameCode::parse(input),
            Err(AppError::InvalidCode),
            "{input}"
        );
    }
}

#[test]
fn host_codes_are_long_enough_and_case_insensitive() {
    let code = HostCode::random(&mut Sequence(3));
    assert!(code.as_str().len() >= 10);
    assert_eq!(
        HostCode::parse(&code.as_str().to_lowercase()).unwrap(),
        code
    );
    assert_eq!(HostCode::parse("ABCDEFGHJ"), Err(AppError::InvalidCode));
}

#[test]
fn secrets_are_redacted_in_debug_output() {
    let host_code = HostCode::parse("ABCDEFGHJKMN").unwrap();
    let token = DeviceToken::parse("secret-token").unwrap();
    assert!(!format!("{host_code:?}").contains("ABCDEFGHJKMN"));
    assert!(!format!("{token:?}").contains("secret-token"));
}

#[test]
fn device_tokens_carry_128_random_bits_as_hex() {
    let token = DeviceToken::random(&mut Sequence(1));
    assert_eq!(token.as_str().len(), 32);
    assert!(token.as_str().chars().all(|c| c.is_ascii_hexdigit()));
}

#[test]
fn token_hashes_are_stable_sha256_and_hide_the_token() {
    let token = DeviceToken::parse("abc").unwrap();
    let hash = token.hash();
    assert_eq!(hash, DeviceToken::parse("abc").unwrap().hash());
    assert_ne!(hash, DeviceToken::parse("abd").unwrap().hash());
    let json = serde_json::to_string(&hash).unwrap();
    assert_eq!(
        json,
        "\"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad\""
    );
}

#[test]
fn empty_or_oversized_tokens_are_invalid() {
    assert_eq!(DeviceToken::parse(""), Err(AppError::InvalidToken));
    assert_eq!(
        DeviceToken::parse(&"a".repeat(129)),
        Err(AppError::InvalidToken)
    );
}

#[test]
fn link_codes_have_eight_unambiguous_characters() {
    let mut random = Sequence(5);
    for _ in 0..100 {
        let code = LinkCode::random(&mut random);
        assert_eq!(code.as_str().len(), 8);
        assert!(!code.as_str().contains(['0', 'O', '1', 'I', 'L']));
    }
}

#[test]
fn link_codes_are_parsed_regardless_of_case() {
    let code = LinkCode::random(&mut Sequence(2));
    assert_eq!(
        LinkCode::parse(&code.as_str().to_lowercase()).unwrap(),
        code
    );
    assert_eq!(LinkCode::parse("ABCDEFG"), Err(AppError::InvalidCode));
    assert_eq!(LinkCode::parse("ABCDEFGHJ"), Err(AppError::InvalidCode));
}

#[test]
fn link_codes_are_redacted_in_debug_output() {
    let code = LinkCode::parse("ABCDEFGH").unwrap();
    assert!(!format!("{code:?}").contains("ABCDEFGH"));
}
