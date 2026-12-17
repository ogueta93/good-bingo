use crate::values::BallNumber;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub struct NumberSet(u128);

impl NumberSet {
    pub const EMPTY: NumberSet = NumberSet(0);

    pub fn full() -> Self {
        BallNumber::all().collect()
    }

    pub fn insert(&mut self, number: BallNumber) {
        self.0 |= Self::bit(number);
    }

    pub fn remove(&mut self, number: BallNumber) {
        self.0 &= !Self::bit(number);
    }

    pub fn contains(self, number: BallNumber) -> bool {
        self.0 & Self::bit(number) != 0
    }

    pub fn len(self) -> usize {
        self.0.count_ones() as usize
    }

    pub fn is_empty(self) -> bool {
        self.0 == 0
    }

    pub fn is_subset_of(self, other: NumberSet) -> bool {
        self.0 & !other.0 == 0
    }

    pub fn intersection(self, other: NumberSet) -> NumberSet {
        NumberSet(self.0 & other.0)
    }

    pub fn union(self, other: NumberSet) -> NumberSet {
        NumberSet(self.0 | other.0)
    }

    pub fn difference(self, other: NumberSet) -> NumberSet {
        NumberSet(self.0 & !other.0)
    }

    pub fn iter(self) -> impl Iterator<Item = BallNumber> {
        BallNumber::all().filter(move |number| self.contains(*number))
    }

    fn bit(number: BallNumber) -> u128 {
        1u128 << number.value()
    }
}

impl FromIterator<BallNumber> for NumberSet {
    fn from_iter<I: IntoIterator<Item = BallNumber>>(numbers: I) -> Self {
        let mut set = NumberSet::EMPTY;
        for number in numbers {
            set.insert(number);
        }
        set
    }
}

#[cfg(test)]
mod tests;
