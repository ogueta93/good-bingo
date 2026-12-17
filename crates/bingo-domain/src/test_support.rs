use crate::card::{Card, CardLayout};
use crate::random::RandomSource;

pub struct SeededRandom(u64);

impl SeededRandom {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl RandomSource for SeededRandom {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z % upper as u64) as usize
    }
}

pub const VALID_LAYOUT: CardLayout = [
    [
        Some(1),
        None,
        Some(21),
        None,
        Some(41),
        None,
        Some(61),
        None,
        Some(81),
    ],
    [
        Some(5),
        Some(12),
        None,
        Some(32),
        None,
        Some(52),
        None,
        Some(72),
        None,
    ],
    [
        None,
        Some(15),
        None,
        Some(35),
        None,
        Some(55),
        None,
        Some(75),
        Some(90),
    ],
];

pub fn valid_card() -> Card {
    Card::new(VALID_LAYOUT).expect("valid layout")
}
