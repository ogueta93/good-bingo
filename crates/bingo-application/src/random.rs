use bingo_domain::RandomSource;

pub struct RecordingRandom<'a, R: RandomSource + ?Sized> {
    inner: &'a mut R,
    recorded: Vec<u32>,
}

impl<'a, R: RandomSource + ?Sized> RecordingRandom<'a, R> {
    pub fn new(inner: &'a mut R) -> Self {
        Self {
            inner,
            recorded: Vec::new(),
        }
    }

    pub fn into_recorded(self) -> Vec<u32> {
        self.recorded
    }
}

impl<R: RandomSource + ?Sized> RandomSource for RecordingRandom<'_, R> {
    fn next_below(&mut self, upper: usize) -> usize {
        let value = self.inner.next_below(upper);
        self.recorded.push(value as u32);
        value
    }
}

pub struct ReplayRandom {
    values: std::vec::IntoIter<u32>,
    diverged: bool,
}

impl ReplayRandom {
    pub fn new(values: Vec<u32>) -> Self {
        Self {
            values: values.into_iter(),
            diverged: false,
        }
    }

    pub fn finished_cleanly(mut self) -> bool {
        !self.diverged && self.values.next().is_none()
    }
}

impl RandomSource for ReplayRandom {
    fn next_below(&mut self, upper: usize) -> usize {
        match self.values.next() {
            Some(value) if (value as usize) < upper => value as usize,
            _ => {
                self.diverged = true;
                0
            }
        }
    }
}

#[cfg(test)]
mod tests;
