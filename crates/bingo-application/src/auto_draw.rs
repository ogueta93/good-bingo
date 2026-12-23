use bingo_domain::GamePhase;
use bingo_protocol::{AutoDrawView, BALL_SHOWN_MS};

use crate::errors::AppError;
use crate::ports::Timestamp;

const MIN_INTERVAL_SECONDS: u32 = 3;
const MAX_INTERVAL_SECONDS: u32 = 60;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub(crate) struct AutoDraw {
    interval_seconds: Option<u32>,
    next_draw_at: Option<Timestamp>,
    last_ball_shown_at: Option<Timestamp>,
}

impl AutoDraw {
    pub fn set(&mut self, interval_seconds: Option<u32>) -> Result<(), AppError> {
        if let Some(interval) = interval_seconds
            && !(MIN_INTERVAL_SECONDS..=MAX_INTERVAL_SECONDS).contains(&interval)
        {
            return Err(AppError::InvalidInterval);
        }
        self.interval_seconds = interval_seconds;
        self.next_draw_at = None;
        Ok(())
    }

    pub fn is_on(self) -> bool {
        self.interval_seconds.is_some()
    }

    pub fn next_draw_at(self) -> Option<Timestamp> {
        self.next_draw_at
    }

    pub fn is_due(self, now: Timestamp) -> bool {
        self.next_draw_at.is_some_and(|at| at <= now)
    }

    pub fn refresh(
        &mut self,
        phase: GamePhase,
        drum_empty: bool,
        claims_pending: bool,
        ball_drawn: bool,
        now: Timestamp,
    ) {
        if ball_drawn {
            self.last_ball_shown_at = Some(now.plus_millis(BALL_SHOWN_MS));
        }
        match (self.interval_seconds, phase) {
            (None, _) => self.next_draw_at = None,
            (Some(_), GamePhase::CardSelection | GamePhase::Finished) => *self = Self::default(),
            (Some(_), _) if drum_empty => *self = Self::default(),
            (Some(_), GamePhase::Paused) => self.next_draw_at = None,
            (Some(_), GamePhase::Drawing) if claims_pending => self.next_draw_at = None,
            (Some(interval), GamePhase::Drawing) => {
                if ball_drawn || self.next_draw_at.is_none() {
                    let start = self.last_ball_shown_at.map_or(now, |shown| shown.max(now));
                    self.next_draw_at = Some(start.plus_seconds(interval));
                }
            }
        }
    }

    pub fn view(self) -> AutoDrawView {
        AutoDrawView {
            interval_seconds: self.interval_seconds,
            next_draw_at: self.next_draw_at.map(Timestamp::millis),
        }
    }
}
