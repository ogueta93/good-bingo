use super::*;

fn position(value: u8) -> DrawPosition {
    DrawPosition::new(value).unwrap()
}

fn submit(book: &mut ClaimBook, card: u32, figure: Figure, at: u8, correct: bool) -> Claim {
    book.submit(
        CardId::new(card),
        PlayerId::new(card),
        figure,
        position(at),
        correct,
        NumberSet::default(),
    )
    .unwrap()
}

fn close_line(book: &mut ClaimBook) {
    let line = submit(book, 99, Figure::Line, 1, true);
    book.resolve(Figure::Line, &[line.id]).unwrap();
}

#[test]
fn incorrect_claims_wait_for_the_host() {
    let mut book = ClaimBook::default();
    let claim = submit(&mut book, 1, Figure::Line, 5, false);
    assert_eq!(claim.status, ClaimStatus::Pending);
    assert!(!claim.correct);
    assert!(book.is_open(Figure::Line));
}

#[test]
fn bingo_cannot_be_claimed_while_the_line_is_open() {
    let mut book = ClaimBook::default();
    assert_eq!(
        book.submit(
            CardId::new(1),
            PlayerId::new(1),
            Figure::Bingo,
            position(5),
            true,
            NumberSet::default()
        ),
        Err(SessionError::LineStillOpen)
    );
    assert!(book.claims().is_empty());
    close_line(&mut book);
    assert!(
        book.submit(
            CardId::new(1),
            PlayerId::new(1),
            Figure::Bingo,
            position(6),
            true,
            NumberSet::default()
        )
        .is_ok()
    );
}

#[test]
fn incorrect_claims_are_never_suggested() {
    let mut book = ClaimBook::default();
    submit(&mut book, 1, Figure::Line, 4, false);
    let correct = submit(&mut book, 2, Figure::Line, 9, true);
    assert_eq!(book.suggested_winners(Figure::Line), vec![correct.id]);
}

#[test]
fn incorrect_claims_cannot_win() {
    let mut book = ClaimBook::default();
    let wrong = submit(&mut book, 1, Figure::Line, 4, false);
    assert_eq!(
        book.resolve(Figure::Line, &[wrong.id]),
        Err(SessionError::ClaimNotCorrect)
    );
    assert!(book.is_open(Figure::Line));
}

#[test]
fn rejecting_a_waiting_claim() {
    let mut book = ClaimBook::default();
    let wrong = submit(&mut book, 1, Figure::Line, 4, false);
    let rejected = book.reject(wrong.id).unwrap();
    assert_eq!(rejected.status, ClaimStatus::Rejected);
    assert!(book.is_open(Figure::Line));
    assert_eq!(book.reject(wrong.id), Err(SessionError::InvalidClaim));
}

#[test]
fn claiming_again_after_a_rejection() {
    let mut book = ClaimBook::default();
    let wrong = submit(&mut book, 1, Figure::Line, 4, false);
    book.reject(wrong.id).unwrap();
    let again = submit(&mut book, 1, Figure::Line, 12, true);
    assert_eq!(again.status, ClaimStatus::Pending);
    assert_eq!(book.suggested_winners(Figure::Line), vec![again.id]);
}

#[test]
fn resolving_discards_waiting_incorrect_claims() {
    let mut book = ClaimBook::default();
    let wrong = submit(&mut book, 1, Figure::Line, 4, false);
    let right = submit(&mut book, 2, Figure::Line, 9, true);
    book.resolve(Figure::Line, &[right.id]).unwrap();
    let statuses: Vec<ClaimStatus> = book.claims().iter().map(|claim| claim.status).collect();
    assert_eq!(statuses, vec![ClaimStatus::Discarded, ClaimStatus::Won]);
    assert_eq!(wrong.id, book.claims()[0].id);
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
fn host_chooses_winners_and_other_pending_claims_are_discarded() {
    let mut book = ClaimBook::default();
    let first = submit(&mut book, 1, Figure::Line, 9, true);
    let second = submit(&mut book, 2, Figure::Line, 10, true);

    let winners = book.resolve(Figure::Line, &[first.id]).unwrap();

    assert_eq!(winners.len(), 1);
    assert_eq!(winners[0].status, ClaimStatus::Won);
    let status_of = |id: ClaimId| book.claims().iter().find(|c| c.id == id).unwrap().status;
    assert_eq!(status_of(second.id), ClaimStatus::Discarded);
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
fn selecting_a_claim_of_another_figure_is_rejected() {
    let mut book = ClaimBook::default();
    let line = submit(&mut book, 1, Figure::Line, 4, true);
    book.resolve(Figure::Line, &[line.id]).unwrap();
    submit(&mut book, 2, Figure::Bingo, 40, true);
    assert_eq!(
        book.resolve(Figure::Bingo, &[line.id]),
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
            true,
            NumberSet::default()
        ),
        Err(SessionError::FigureClosed)
    );
}

#[test]
fn resolving_bingo_closes_both_figures() {
    let mut book = ClaimBook::default();
    close_line(&mut book);
    let winner = submit(&mut book, 1, Figure::Bingo, 40, true);
    let late = submit(&mut book, 2, Figure::Bingo, 41, true);
    book.resolve(Figure::Bingo, &[winner.id]).unwrap();
    assert!(!book.is_open(Figure::Line));
    assert!(!book.is_open(Figure::Bingo));
    let late_status = book
        .claims()
        .iter()
        .find(|c| c.id == late.id)
        .unwrap()
        .status;
    assert_eq!(late_status, ClaimStatus::Discarded);
}
