use std::net::Ipv4Addr;

use super::*;

const ALICE: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1));
const BOB: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 2));

#[test]
fn ten_failures_in_a_minute_limit_the_address() {
    let mut limiter = FailedJoinLimiter::default();
    let start = Instant::now();
    for _ in 0..9 {
        limiter.record_failure(ALICE, start);
    }
    assert!(!limiter.is_limited(ALICE, start));
    limiter.record_failure(ALICE, start);
    assert!(limiter.is_limited(ALICE, start));
    assert!(!limiter.is_limited(BOB, start));
}

#[test]
fn failures_older_than_a_minute_are_forgotten() {
    let mut limiter = FailedJoinLimiter::default();
    let start = Instant::now();
    for second in 0..10 {
        limiter.record_failure(ALICE, start + Duration::from_secs(second));
    }
    assert!(limiter.is_limited(ALICE, start + Duration::from_secs(59)));
    assert!(!limiter.is_limited(ALICE, start + Duration::from_secs(60)));
    assert!(limiter.failures.get(&ALICE).is_some_and(|f| f.len() == 9));
    assert!(!limiter.is_limited(ALICE, start + Duration::from_secs(120)));
    assert!(limiter.failures.is_empty());
}
