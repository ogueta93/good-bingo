use std::collections::{HashMap, VecDeque};
use std::net::IpAddr;
use std::time::{Duration, Instant};

const MAX_FAILURES: usize = 10;
const WINDOW: Duration = Duration::from_secs(60);

#[derive(Debug, Default)]
pub struct FailedJoinLimiter {
    failures: HashMap<IpAddr, VecDeque<Instant>>,
}

impl FailedJoinLimiter {
    pub fn is_limited(&mut self, address: IpAddr, now: Instant) -> bool {
        self.prune(now);
        self.failures
            .get(&address)
            .is_some_and(|failures| failures.len() >= MAX_FAILURES)
    }

    pub fn record_failure(&mut self, address: IpAddr, now: Instant) {
        self.failures.entry(address).or_default().push_back(now);
    }

    fn prune(&mut self, now: Instant) {
        self.failures.retain(|_, failures| {
            while failures
                .front()
                .is_some_and(|at| now.duration_since(*at) >= WINDOW)
            {
                failures.pop_front();
            }
            !failures.is_empty()
        });
    }
}

#[cfg(test)]
mod tests;
