pub trait RandomSource {
    /// Returns a uniformly distributed index in `0..upper`. `upper` is always greater than zero.
    fn next_below(&mut self, upper: usize) -> usize;
}

pub(crate) fn shuffle<T, R: RandomSource + ?Sized>(items: &mut [T], random: &mut R) {
    for last in (1..items.len()).rev() {
        let chosen = random.next_below(last + 1);
        items.swap(last, chosen);
    }
}
