use super::*;
use crate::test_support::valid_card;
use crate::values::BallNumber;

fn drawn(values: &[u8]) -> NumberSet {
    values
        .iter()
        .map(|value| BallNumber::new(*value).unwrap())
        .collect()
}

#[test]
fn line_progress_uses_the_most_complete_row() {
    let progress = Progress::of_card(&valid_card(), drawn(&[1, 21, 41, 61, 5]));
    assert_eq!(progress.line, 80);
}

#[test]
fn bingo_progress_counts_drawn_numbers() {
    let progress = Progress::of_card(&valid_card(), drawn(&[1, 21, 41, 61, 81, 5, 12, 32, 52]));
    assert_eq!(progress.bingo, 60);
}

#[test]
fn player_progress_uses_the_best_card() {
    let best = Progress::best([
        Progress {
            line: 40,
            bingo: 70,
        },
        Progress {
            line: 80,
            bingo: 20,
        },
    ]);
    assert_eq!(
        best,
        Progress {
            line: 80,
            bingo: 70
        }
    );
}
