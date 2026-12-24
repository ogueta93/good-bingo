use std::collections::BTreeSet;

use crate::errors::SessionError;
use crate::number_set::NumberSet;
use crate::values::{CardId, DrawPosition, PlayerId};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Figure {
    Line,
    Bingo,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct ClaimId(u32);

impl ClaimId {
    pub fn new(value: u32) -> Self {
        Self(value)
    }

    pub fn value(self) -> u32 {
        self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ClaimStatus {
    Pending,
    Rejected,
    Won,
    Discarded,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Claim {
    pub id: ClaimId,
    pub card: CardId,
    pub player: PlayerId,
    pub figure: Figure,
    pub position: DrawPosition,
    pub correct: bool,
    pub status: ClaimStatus,
    pub marks: NumberSet,
}

impl Claim {
    fn is_pending(&self) -> bool {
        self.status == ClaimStatus::Pending
    }
}

#[derive(Debug, Clone)]
pub(crate) struct ClaimBook {
    claims: Vec<Claim>,
    line_open: bool,
    bingo_open: bool,
}

impl Default for ClaimBook {
    fn default() -> Self {
        Self {
            claims: Vec::new(),
            line_open: true,
            bingo_open: true,
        }
    }
}

impl ClaimBook {
    pub fn is_open(&self, figure: Figure) -> bool {
        match figure {
            Figure::Line => self.line_open,
            Figure::Bingo => self.bingo_open,
        }
    }

    pub fn claims(&self) -> &[Claim] {
        &self.claims
    }

    pub fn submit(
        &mut self,
        card: CardId,
        player: PlayerId,
        figure: Figure,
        position: DrawPosition,
        correct: bool,
        marks: NumberSet,
    ) -> Result<Claim, SessionError> {
        self.ensure_claimable(figure)?;
        if self.pending(figure).any(|pending| pending.card == card) {
            return Err(SessionError::CardUnderReview(card));
        }
        let claim = Claim {
            id: ClaimId::new(self.claims.len() as u32 + 1),
            card,
            player,
            figure,
            position,
            correct,
            status: ClaimStatus::Pending,
            marks,
        };
        self.claims.push(claim.clone());
        Ok(claim)
    }

    pub fn ensure_claimable(&self, figure: Figure) -> Result<(), SessionError> {
        if !self.is_open(figure) {
            return Err(SessionError::FigureClosed);
        }
        if figure == Figure::Bingo && self.line_open {
            return Err(SessionError::LineStillOpen);
        }
        Ok(())
    }

    pub fn reject(&mut self, id: ClaimId) -> Result<Claim, SessionError> {
        let claim = self
            .claims
            .iter_mut()
            .find(|claim| claim.id == id && claim.is_pending())
            .ok_or(SessionError::InvalidClaim)?;
        claim.status = ClaimStatus::Rejected;
        Ok(claim.clone())
    }

    pub fn suggested_winners(&self, figure: Figure) -> Vec<ClaimId> {
        let pending: Vec<&Claim> = self.pending(figure).filter(|claim| claim.correct).collect();
        let Some(earliest) = pending.iter().map(|claim| claim.position).min() else {
            return Vec::new();
        };
        pending
            .into_iter()
            .filter(|claim| claim.position == earliest)
            .map(|claim| claim.id)
            .collect()
    }

    pub fn resolve(
        &mut self,
        figure: Figure,
        selected: &[ClaimId],
    ) -> Result<Vec<Claim>, SessionError> {
        if !self.is_open(figure) {
            return Err(SessionError::FigureClosed);
        }
        let selected: BTreeSet<ClaimId> = selected.iter().copied().collect();
        if selected.is_empty() {
            return Err(SessionError::NoWinnersSelected);
        }
        let pending: BTreeSet<ClaimId> = self.pending(figure).map(|claim| claim.id).collect();
        if !selected.is_subset(&pending) {
            return Err(SessionError::InvalidClaim);
        }
        let all_correct = self
            .pending(figure)
            .filter(|claim| selected.contains(&claim.id))
            .all(|claim| claim.correct);
        if !all_correct {
            return Err(SessionError::ClaimNotCorrect);
        }

        let mut winners = Vec::new();
        for claim in self.claims.iter_mut() {
            if claim.figure != figure || !claim.is_pending() {
                continue;
            }
            if selected.contains(&claim.id) {
                claim.status = ClaimStatus::Won;
                winners.push(claim.clone());
            } else {
                claim.status = ClaimStatus::Discarded;
            }
        }
        self.close(figure);
        Ok(winners)
    }

    fn close(&mut self, figure: Figure) {
        self.line_open = false;
        if figure == Figure::Bingo {
            self.bingo_open = false;
            for claim in self.claims.iter_mut() {
                if claim.is_pending() {
                    claim.status = ClaimStatus::Discarded;
                }
            }
        }
    }

    pub fn has_pending(&self) -> bool {
        self.claims.iter().any(Claim::is_pending)
    }

    pub fn ensure_not_under_review(&self, card: CardId) -> Result<(), SessionError> {
        if self
            .claims
            .iter()
            .any(|claim| claim.card == card && claim.is_pending())
        {
            return Err(SessionError::CardUnderReview(card));
        }
        Ok(())
    }

    fn pending(&self, figure: Figure) -> impl Iterator<Item = &Claim> {
        self.claims
            .iter()
            .filter(move |claim| claim.figure == figure && claim.is_pending())
    }
}

#[cfg(test)]
mod tests;
