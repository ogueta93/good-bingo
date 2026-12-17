use super::*;

#[test]
fn ball_number_accepts_1_to_90() {
    assert!(BallNumber::new(1).is_ok());
    assert!(BallNumber::new(90).is_ok());
}

#[test]
fn ball_number_rejects_out_of_range() {
    assert_eq!(BallNumber::new(0), Err(ValueError::BallNumberOutOfRange(0)));
    assert_eq!(
        BallNumber::new(91),
        Err(ValueError::BallNumberOutOfRange(91))
    );
}

#[test]
fn ball_number_columns_follow_decades_with_90_in_the_last_column() {
    let column = |value| BallNumber::new(value).unwrap().column();
    assert_eq!(column(1), 0);
    assert_eq!(column(9), 0);
    assert_eq!(column(10), 1);
    assert_eq!(column(79), 7);
    assert_eq!(column(80), 8);
    assert_eq!(column(90), 8);
}

#[test]
fn all_ball_numbers_are_listed_once() {
    assert_eq!(BallNumber::all().count(), 90);
}

#[test]
fn percentage_rejects_values_above_100() {
    assert!(Percentage::new(100).is_ok());
    assert_eq!(
        Percentage::new(101),
        Err(ValueError::PercentageOutOfRange(101))
    );
}

#[test]
fn money_percentage_rounds_down_to_the_cent() {
    let pool = Money::from_cents(1001);
    assert_eq!(
        pool.percentage(Percentage::new(50).unwrap()),
        Money::from_cents(500)
    );
}

#[test]
fn money_split_returns_share_and_leftover() {
    assert_eq!(
        Money::from_cents(1000).split(3),
        (Money::from_cents(333), Money::from_cents(1))
    );
}

#[test]
fn money_displays_euros_and_cents() {
    assert_eq!(Money::from_cents(5550).to_string(), "55.50");
}

#[test]
fn balance_can_be_negative() {
    let balance = Balance::between(Money::from_cents(500), Money::from_cents(600));
    assert_eq!(balance.cents(), -100);
}

#[test]
fn draw_position_rejects_values_above_90() {
    assert!(DrawPosition::new(90).is_ok());
    assert_eq!(
        DrawPosition::new(91),
        Err(ValueError::DrawPositionOutOfRange(91))
    );
}
