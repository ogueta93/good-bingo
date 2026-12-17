use bingo_domain::{PlayerId, RandomSource, Session, WinProbabilityEstimator};
use bingo_protocol::{PlayerProbability, ProbabilitiesView};

#[derive(Debug, Clone)]
pub struct ProbabilityJob {
    session: Session,
    game: u32,
    after_ball: u8,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ProbabilityResult {
    pub game: u32,
    pub after_ball: u8,
    pub view: ProbabilitiesView,
}

impl ProbabilityJob {
    pub(crate) fn new(session: Session) -> Self {
        Self {
            game: session.game_number().value(),
            after_ball: session.drum().position().value(),
            session,
        }
    }

    pub fn run<R: RandomSource + ?Sized>(
        self,
        estimator: &WinProbabilityEstimator,
        random: &mut R,
    ) -> Option<ProbabilityResult> {
        let probabilities = self.session.win_probabilities(estimator, random).ok()?;
        let to_view = |percentages: std::collections::BTreeMap<PlayerId, f64>| {
            percentages
                .into_iter()
                .map(|(player, percent)| PlayerProbability {
                    player: player.value(),
                    percent,
                })
                .collect::<Vec<_>>()
        };
        Some(ProbabilityResult {
            game: self.game,
            after_ball: self.after_ball,
            view: ProbabilitiesView {
                line: probabilities.line.map(to_view),
                bingo: to_view(probabilities.bingo),
            },
        })
    }
}
