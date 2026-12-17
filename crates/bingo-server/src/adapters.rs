use std::time::{SystemTime, UNIX_EPOCH};

use bingo_application::{
    Clock, CodeGenerator, DeviceToken, GameCode, HostCode, LinkCode, Timestamp, TokenGenerator,
};
use bingo_domain::RandomSource;
use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};

pub struct SystemRandom(StdRng);

impl SystemRandom {
    pub fn new() -> Self {
        Self(StdRng::from_os_rng())
    }
}

impl Default for SystemRandom {
    fn default() -> Self {
        Self::new()
    }
}

impl RandomSource for SystemRandom {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0.random_range(0..upper)
    }
}

impl CodeGenerator for SystemRandom {
    fn game_code(&mut self) -> GameCode {
        GameCode::random(self)
    }

    fn host_code(&mut self) -> HostCode {
        HostCode::random(self)
    }

    fn link_code(&mut self) -> LinkCode {
        LinkCode::random(self)
    }
}

impl TokenGenerator for SystemRandom {
    fn token(&mut self) -> DeviceToken {
        DeviceToken::random(self)
    }
}

#[derive(Debug, Clone, Copy, Default)]
pub struct SystemClock;

impl Clock for SystemClock {
    fn now(&self) -> Timestamp {
        let millis = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|elapsed| elapsed.as_millis() as u64)
            .unwrap_or_default();
        Timestamp::from_millis(millis)
    }
}
