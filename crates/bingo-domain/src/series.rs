use crate::card::{COLUMNS, Card, CardLayout, ROWS};
use crate::errors::SessionError;
use crate::random::{RandomSource, shuffle};
use crate::values::BallNumber;

const CARDS_PER_SERIES: usize = 6;
const NUMBERS_PER_CARD: usize = 15;
const NUMBERS_PER_ROW: usize = 5;
const MAX_ATTEMPTS: usize = 1_000;

type ColumnCounts = [[usize; COLUMNS]; CARDS_PER_SERIES];
type CardColumns = [Vec<BallNumber>; COLUMNS];

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Series {
    cards: [Card; CARDS_PER_SERIES],
}

impl Series {
    pub fn cards(&self) -> &[Card; CARDS_PER_SERIES] {
        &self.cards
    }

    pub fn into_cards(self) -> [Card; CARDS_PER_SERIES] {
        self.cards
    }

    pub(crate) fn generate<R: RandomSource + ?Sized>(random: &mut R) -> Result<Self, SessionError> {
        (0..MAX_ATTEMPTS)
            .find_map(|_| Self::try_generate(random))
            .ok_or(SessionError::SeriesGenerationFailed)
    }

    fn try_generate<R: RandomSource + ?Sized>(random: &mut R) -> Option<Self> {
        let counts = distribute_counts(random)?;
        let dealt = deal_numbers(&counts, random);
        let cards: Vec<Card> = dealt
            .iter()
            .map(|columns| layout_rows(columns, random).and_then(|layout| Card::new(layout).ok()))
            .collect::<Option<_>>()?;
        let cards = cards.try_into().ok()?;
        Some(Self { cards })
    }
}

fn column_numbers(column: usize) -> Vec<BallNumber> {
    BallNumber::all()
        .filter(|number| number.column() == column)
        .collect()
}

fn distribute_counts<R: RandomSource + ?Sized>(random: &mut R) -> Option<ColumnCounts> {
    let mut counts = [[1; COLUMNS]; CARDS_PER_SERIES];
    let mut pending = [NUMBERS_PER_CARD - COLUMNS; CARDS_PER_SERIES];
    let mut columns: Vec<usize> = (0..COLUMNS).collect();
    shuffle(&mut columns, random);

    for column in columns {
        let extra = column_numbers(column).len() - CARDS_PER_SERIES;
        for _ in 0..extra {
            let eligible: Vec<usize> = (0..CARDS_PER_SERIES)
                .filter(|&card| pending[card] > 0 && counts[card][column] < ROWS)
                .collect();
            if eligible.is_empty() {
                return None;
            }
            let card = eligible[random.next_below(eligible.len())];
            counts[card][column] += 1;
            pending[card] -= 1;
        }
    }
    Some(counts)
}

fn deal_numbers<R: RandomSource + ?Sized>(
    counts: &ColumnCounts,
    random: &mut R,
) -> [CardColumns; CARDS_PER_SERIES] {
    let mut dealt: [CardColumns; CARDS_PER_SERIES] = Default::default();
    for column in 0..COLUMNS {
        let mut numbers = column_numbers(column);
        shuffle(&mut numbers, random);
        let mut remaining = numbers.into_iter();
        for (card, card_counts) in counts.iter().enumerate() {
            let mut taken: Vec<BallNumber> = remaining.by_ref().take(card_counts[column]).collect();
            taken.sort();
            dealt[card][column] = taken;
        }
    }
    dealt
}

fn layout_rows<R: RandomSource + ?Sized>(
    columns: &CardColumns,
    random: &mut R,
) -> Option<CardLayout> {
    let mut order: Vec<usize> = (0..COLUMNS).collect();
    shuffle(&mut order, random);
    order.sort_by_key(|&column| std::cmp::Reverse(columns[column].len()));

    let mut layout: CardLayout = [[None; COLUMNS]; ROWS];
    let mut row_counts = [0; ROWS];
    place_columns(&order, columns, &mut layout, &mut row_counts, random).then_some(layout)
}

fn place_columns<R: RandomSource + ?Sized>(
    order: &[usize],
    columns: &CardColumns,
    layout: &mut CardLayout,
    row_counts: &mut [usize; ROWS],
    random: &mut R,
) -> bool {
    let Some((&column, rest)) = order.split_first() else {
        return true;
    };
    let numbers = &columns[column];
    let mut options = row_combinations(numbers.len());
    shuffle(&mut options, random);

    for rows in options {
        if rows.iter().any(|&row| row_counts[row] >= NUMBERS_PER_ROW) {
            continue;
        }
        for (&row, number) in rows.iter().zip(numbers) {
            layout[row][column] = Some(number.value());
            row_counts[row] += 1;
        }
        if place_columns(rest, columns, layout, row_counts, random) {
            return true;
        }
        for &row in &rows {
            layout[row][column] = None;
            row_counts[row] -= 1;
        }
    }
    false
}

fn row_combinations(size: usize) -> Vec<Vec<usize>> {
    match size {
        1 => vec![vec![0], vec![1], vec![2]],
        2 => vec![vec![0, 1], vec![0, 2], vec![1, 2]],
        3 => vec![vec![0, 1, 2]],
        _ => Vec::new(),
    }
}

#[cfg(test)]
mod tests;
