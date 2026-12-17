use std::collections::BTreeSet;

use crate::errors::SessionError;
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
    pub status: ClaimStatus,
}

impl Claim {
    pub fn is_valid(&self) -> bool {
        self.status != ClaimStatus::Rejected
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
        valid: bool,
    ) -> Result<Claim, SessionError> {
        if !self.is_open(figure) {
            return Err(SessionError::FigureClosed);
        }
        let claim = Claim {
            id: ClaimId::new(self.claims.len() as u32 + 1),
            card,
            player,
            figure,
            position,
            status: if valid {
                ClaimStatus::Pending
            } else {
                ClaimStatus::Rejected
            },
        };
        self.claims.push(claim.clone());
        Ok(claim)
    }

    pub fn suggested_winners(&self, figure: Figure) -> Vec<ClaimId> {
        let pending: Vec<&Claim> = self.pending(figure).collect();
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

        let mut winners = Vec::new();
        for claim in self.claims.iter_mut() {
            if claim.figure != figure || claim.status != ClaimStatus::Pending {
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
                if claim.status == ClaimStatus::Pending {
                    claim.status = ClaimStatus::Discarded;
                }
            }
        }
    }

    fn pending(&self, figure: Figure) -> impl Iterator<Item = &Claim> {
        self.claims
            .iter()
            .filter(move |claim| claim.figure == figure && claim.status == ClaimStatus::Pending)
    }
}

#[cfg(test)]
mod tests;
