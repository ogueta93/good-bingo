use super::*;
use crate::test_support::VALID_LAYOUT;

#[test]
fn valid_card_is_accepted() {
    let card = Card::new(VALID_LAYOUT).unwrap();
    assert_eq!(card.numbers().len(), 15);
    assert!(card.rows().iter().all(|row| row.len() == 5));
    assert_eq!(card.layout(), VALID_LAYOUT);
}

#[test]
fn number_90_belongs_to_the_last_column() {
    let card = Card::new(VALID_LAYOUT).unwrap();
    assert_eq!(card.cell(2, 8), Some(BallNumber::new(90).unwrap()));
}

#[test]
fn row_with_wrong_number_count_is_rejected() {
    let mut layout = VALID_LAYOUT;
    layout[0][1] = Some(10);
    assert_eq!(
        Card::new(layout),
        Err(CardError::InvalidRow { row: 1, count: 6 })
    );
}

#[test]
fn number_outside_its_column_range_is_rejected() {
    let mut layout = VALID_LAYOUT;
    layout[1][1] = Some(25);
    assert_eq!(
        Card::new(layout),
        Err(CardError::ColumnRange {
            number: 25,
            column: 2
        })
    );
}

#[test]
fn number_outside_1_to_90_is_rejected() {
    let mut layout = VALID_LAYOUT;
    layout[2][8] = Some(91);
    assert_eq!(
        Card::new(layout),
        Err(CardError::InvalidNumber { number: 91 })
    );
}

#[test]
fn empty_column_is_rejected() {
    let mut layout = VALID_LAYOUT;
    layout[0][0] = None;
    layout[0][1] = Some(10);
    layout[1][0] = None;
    layout[1][2] = Some(25);
    assert_eq!(Card::new(layout), Err(CardError::EmptyColumn { column: 1 }));
}

#[test]
fn unsorted_column_is_rejected() {
    let mut layout = VALID_LAYOUT;
    layout[1][1] = Some(15);
    layout[2][1] = Some(12);
    assert_eq!(
        Card::new(layout),
        Err(CardError::UnsortedColumn { column: 2 })
    );
}

#[test]
fn physical_origin_is_detected() {
    assert!(CardOrigin::Physical.is_physical());
    assert!(
        !CardOrigin::Pool {
            series: SeriesId::new(1)
        }
        .is_physical()
    );
}
