use bingo_domain::RandomSource;

use super::*;

struct Counter(usize);

impl RandomSource for Counter {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 += 1;
        self.0 % upper
    }
}

#[test]
fn recording_passes_values_through_and_records_them() {
    let mut inner = Counter(0);
    let mut recording = RecordingRandom::new(&mut inner);
    let values: Vec<usize> = (0..4).map(|_| recording.next_below(10)).collect();
    assert_eq!(values, vec![1, 2, 3, 4]);
    assert_eq!(recording.into_recorded(), vec![1, 2, 3, 4]);
}

#[test]
fn replay_returns_the_recorded_values_in_order() {
    let mut replay = ReplayRandom::new(vec![4, 0, 7]);
    assert_eq!(replay.next_below(5), 4);
    assert_eq!(replay.next_below(5), 0);
    assert_eq!(replay.next_below(8), 7);
    assert!(replay.finished_cleanly());
}

#[test]
fn replay_detects_leftover_values() {
    let mut replay = ReplayRandom::new(vec![1, 2]);
    replay.next_below(5);
    assert!(!replay.finished_cleanly());
}

#[test]
fn replay_detects_running_out_of_values() {
    let mut replay = ReplayRandom::new(vec![1]);
    replay.next_below(5);
    replay.next_below(5);
    assert!(!replay.finished_cleanly());
}

#[test]
fn replay_detects_values_out_of_range() {
    let mut replay = ReplayRandom::new(vec![9]);
    assert_eq!(replay.next_below(5), 0);
    assert!(!replay.finished_cleanly());
}
