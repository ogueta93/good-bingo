use std::net::Ipv4Addr;

use super::*;

const ALICE: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1));
const BOB: IpAddr = IpAddr::V4(Ipv4Addr::new(10, 0, 0, 2));

fn ten_a_minute() -> AddressLimiter {
    AddressLimiter::new(10, Duration::from_secs(60))
}

#[test]
fn reaching_the_limit_stops_only_that_address() {
    let mut limiter = ten_a_minute();
    let start = Instant::now();
    for _ in 0..9 {
        limiter.record(ALICE, start);
    }
    assert!(!limiter.is_limited(ALICE, start));
    limiter.record(ALICE, start);
    assert!(limiter.is_limited(ALICE, start));
    assert!(!limiter.is_limited(BOB, start));
}

#[test]
fn what_left_the_window_is_forgotten() {
    let mut limiter = ten_a_minute();
    let start = Instant::now();
    for second in 0..10 {
        limiter.record(ALICE, start + Duration::from_secs(second));
    }
    assert!(limiter.is_limited(ALICE, start + Duration::from_secs(59)));
    assert!(!limiter.is_limited(ALICE, start + Duration::from_secs(60)));
    assert!(limiter.seen.get(&ALICE).is_some_and(|seen| seen.len() == 9));
    assert!(!limiter.is_limited(ALICE, start + Duration::from_secs(120)));
    assert!(limiter.seen.is_empty());
}

#[test]
fn refused_attempts_do_not_extend_the_wait() {
    let mut limiter = AddressLimiter::new(1, Duration::from_secs(60));
    let start = Instant::now();
    assert!(limiter.try_acquire(ALICE, start));
    assert!(!limiter.try_acquire(ALICE, start + Duration::from_secs(59)));
    assert!(limiter.try_acquire(ALICE, start + Duration::from_secs(60)));
}

#[test]
fn an_ipv6_network_counts_as_one_address() {
    let mut limiter = AddressLimiter::new(1, Duration::from_secs(60));
    let now = Instant::now();
    limiter.record("2001:db8:1:2::1".parse().unwrap(), now);
    assert!(limiter.is_limited("2001:db8:1:2:ffff::9".parse().unwrap(), now));
    assert!(!limiter.is_limited("2001:db8:1:3::1".parse().unwrap(), now));

    limiter.record("::ffff:10.0.0.1".parse().unwrap(), now);
    assert!(limiter.is_limited(ALICE, now));
    assert!(!limiter.is_limited(BOB, now));
}

#[test]
fn a_budget_allows_a_burst_and_then_a_steady_rate() {
    let start = Instant::now();
    let mut budget = Budget::new(100, 5, start);
    let spent = |budget: &mut Budget, at| (0..1_000).filter(|_| budget.spend(at)).count();
    assert_eq!(spent(&mut budget, start), 100);
    assert_eq!(spent(&mut budget, start + Duration::from_secs(2)), 10);
    assert_eq!(spent(&mut budget, start + Duration::from_secs(3600)), 100);
}
