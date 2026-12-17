use super::*;

fn position(value: u8) -> DrawPosition {
    DrawPosition::new(value).unwrap()
}

fn submit(book: &mut ClaimBook, card: u32, figure: Figure, at: u8, valid: bool) -> Claim {
    book.submit(
        CardId::new(card),
        PlayerId::new(card),
        figure,
        position(at),
        valid,
    )
    .unwrap()
}

#[test]
fn invalid_claims_are_recorded_as_rejected() {
    let mut book = ClaimBook::default();
    let claim = submit(&mut book, 1, Figure::Line, 5, false);
    assert_eq!(claim.status, ClaimStatus::Rejected);
    assert!(!claim.is_valid());
    assert!(book.is_open(Figure::Line));
}

#[test]
fn earlier_claim_is_suggested() {
    let mut book = ClaimBook::default();
    let diego = submit(&mut book, 1, Figure::Line, 9, true);
    submit(&mut book, 2, Figure::Line, 10, true);
    assert_eq!(book.suggested_winners(Figure::Line), vec![diego.id]);
}

#[test]
fn claims_at_the_same_ball_are_suggested_together() {
    let mut book = ClaimBook::default();
    let first = submit(&mut book, 1, Figure::Line, 9, true);
    let second = submit(&mut book, 2, Figure::Line, 9, true);
    assert_eq!(
        book.suggested_winners(Figure::Line),
        vec![first.id, second.id]
    );
}

#[test]
fn rejected_claims_are_never_suggested() {
    let mut book = ClaimBook::default();
    submit(&mut book, 1, Figure::Line, 3, false);
    let valid = submit(&mut book, 2, Figure::Line, 8, true);
    assert_eq!(book.suggested_winners(Figure::Line), vec![valid.id]);
}

#[test]
fn host_chooses_winners_and_other_pending_claims_are_discarded() {
    let mut book = ClaimBook::default();
    let first = submit(&mut book, 1, Figure::Line, 9, true);
    let second = submit(&mut book, 2, Figure::Line, 10, true);
    let bingo = submit(&mut book, 3, Figure::Bingo, 10, true);

    let winners = book.resolve(Figure::Line, &[first.id]).unwrap();

    assert_eq!(winners.len(), 1);
    assert_eq!(winners[0].status, ClaimStatus::Won);
    let status_of = |id: ClaimId| book.claims().iter().find(|c| c.id == id).unwrap().status;
    assert_eq!(status_of(second.id), ClaimStatus::Discarded);
    assert_eq!(status_of(bingo.id), ClaimStatus::Pending);
    assert!(!book.is_open(Figure::Line));
    assert!(book.is_open(Figure::Bingo));
}

#[test]
fn host_can_choose_several_winners() {
    let mut book = ClaimBook::default();
    let first = submit(&mut book, 1, Figure::Line, 9, true);
    let second = submit(&mut book, 2, Figure::Line, 10, true);
    let winners = book.resolve(Figure::Line, &[first.id, second.id]).unwrap();
    assert_eq!(winners.len(), 2);
}

#[test]
fn selecting_an_invalid_claim_is_rejected() {
    let mut book = ClaimBook::default();
    let rejected = submit(&mut book, 1, Figure::Line, 4, false);
    assert_eq!(
        book.resolve(Figure::Line, &[rejected.id]),
        Err(SessionError::InvalidClaim)
    );
}

#[test]
fn selecting_a_claim_of_another_figure_is_rejected() {
    let mut book = ClaimBook::default();
    let bingo = submit(&mut book, 1, Figure::Bingo, 4, true);
    assert_eq!(
        book.resolve(Figure::Line, &[bingo.id]),
        Err(SessionError::InvalidClaim)
    );
}

#[test]
fn resolving_without_winners_is_rejected() {
    let mut book = ClaimBook::default();
    assert_eq!(
        book.resolve(Figure::Line, &[]),
        Err(SessionError::NoWinnersSelected)
    );
}

#[test]
fn line_claim_after_line_is_closed_is_rejected() {
    let mut book = ClaimBook::default();
    let claim = submit(&mut book, 1, Figure::Line, 9, true);
    book.resolve(Figure::Line, &[claim.id]).unwrap();
    assert_eq!(
        book.submit(
            CardId::new(2),
            PlayerId::new(2),
            Figure::Line,
            position(10),
            true
        ),
        Err(SessionError::FigureClosed)
    );
}

#[test]
fn resolving_bingo_closes_both_figures() {
    let mut book = ClaimBook::default();
    let line = submit(&mut book, 1, Figure::Line, 9, true);
    let bingo = submit(&mut book, 2, Figure::Bingo, 40, true);
    book.resolve(Figure::Bingo, &[bingo.id]).unwrap();
    assert!(!book.is_open(Figure::Line));
    assert!(!book.is_open(Figure::Bingo));
    let line_status = book
        .claims()
        .iter()
        .find(|c| c.id == line.id)
        .unwrap()
        .status;
    assert_eq!(line_status, ClaimStatus::Discarded);
}
