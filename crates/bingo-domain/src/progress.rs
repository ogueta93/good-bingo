use crate::card::Card;
use crate::number_set::NumberSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Progress {
    pub line: u8,
    pub bingo: u8,
}

impl Progress {
    pub fn of_card(card: &Card, drawn: NumberSet) -> Self {
        let best_row = card
            .rows()
            .iter()
            .map(|row| percentage(row.intersection(drawn).len(), row.len()))
            .max()
            .unwrap_or_default();
        let numbers = card.numbers();
        Self {
            line: best_row,
            bingo: percentage(numbers.intersection(drawn).len(), numbers.len()),
        }
    }

    pub fn best<I: IntoIterator<Item = Progress>>(progresses: I) -> Self {
        progresses
            .into_iter()
            .fold(Progress::default(), |best, progress| Progress {
                line: best.line.max(progress.line),
                bingo: best.bingo.max(progress.bingo),
            })
    }
}

fn percentage(part: usize, total: usize) -> u8 {
    if total == 0 {
        return 0;
    }
    (part * 100 / total) as u8
}

#[cfg(test)]
mod tests;
