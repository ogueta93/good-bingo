use std::collections::{HashMap, VecDeque};
use std::net::{IpAddr, Ipv6Addr};
use std::time::{Duration, Instant};

const IPV6_NETWORK_MASK: u128 = !0 << 64;

/// Counts what each client address did within a sliding window of time.
#[derive(Debug)]
pub struct AddressLimiter {
    limit: usize,
    window: Duration,
    seen: HashMap<IpAddr, VecDeque<Instant>>,
}

impl AddressLimiter {
    pub fn new(limit: usize, window: Duration) -> Self {
        Self {
            limit,
            window,
            seen: HashMap::new(),
        }
    }

    pub fn is_limited(&mut self, address: IpAddr, now: Instant) -> bool {
        self.prune(now);
        self.seen
            .get(&network_of(address))
            .is_some_and(|seen| seen.len() >= self.limit)
    }

    pub fn record(&mut self, address: IpAddr, now: Instant) {
        self.seen
            .entry(network_of(address))
            .or_default()
            .push_back(now);
    }

    pub fn try_acquire(&mut self, address: IpAddr, now: Instant) -> bool {
        let allowed = !self.is_limited(address, now);
        if allowed {
            self.record(address, now);
        }
        allowed
    }

    fn prune(&mut self, now: Instant) {
        let window = self.window;
        self.seen.retain(|_, seen| {
            while seen
                .front()
                .is_some_and(|at| now.duration_since(*at) >= window)
            {
                seen.pop_front();
            }
            !seen.is_empty()
        });
    }
}

/// Allows a burst of actions and then a steady rate.
#[derive(Debug, Clone, Copy)]
pub struct Budget {
    burst: f64,
    per_second: f64,
    left: f64,
    at: Instant,
}

impl Budget {
    pub fn new(burst: u32, per_second: u32, now: Instant) -> Self {
        Self {
            burst: f64::from(burst),
            per_second: f64::from(per_second),
            left: f64::from(burst),
            at: now,
        }
    }

    pub fn spend(&mut self, now: Instant) -> bool {
        let earned = now.duration_since(self.at).as_secs_f64() * self.per_second;
        self.left = (self.left + earned).min(self.burst);
        self.at = now;
        let enough = self.left >= 1.0;
        if enough {
            self.left -= 1.0;
        }
        enough
    }
}

/// An IPv6 client can use any address of its /64, so the whole network counts as one.
pub fn network_of(address: IpAddr) -> IpAddr {
    match address.to_canonical() {
        IpAddr::V6(address) => {
            IpAddr::V6(Ipv6Addr::from_bits(address.to_bits() & IPV6_NETWORK_MASK))
        }
        address => address,
    }
}

#[cfg(test)]
mod tests;
