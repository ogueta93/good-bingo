use crate::claims::{Claim, Figure};
use crate::drum::DrawnBall;
use crate::prizes::Settlement;
use crate::values::{BallNumber, CardId, GameNumber, Money, PlayerId};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SessionEvent {
    SessionCreated,
    PlayerJoined {
        player: PlayerId,
    },
    ConfigurationChanged,
    SeriesAdded {
        cards: Vec<CardId>,
    },
    CardReserved {
        player: PlayerId,
        card: CardId,
    },
    CardReleased {
        player: PlayerId,
        card: CardId,
    },
    PhysicalCardRegistered {
        player: PlayerId,
        card: CardId,
    },
    DrawingStarted {
        game: GameNumber,
        pool: Money,
    },
    BallDrawn {
        ball: DrawnBall,
    },
    GamePaused,
    GameResumed,
    NumberMarked {
        card: CardId,
        number: BallNumber,
    },
    NumberUnmarked {
        card: CardId,
        number: BallNumber,
    },
    ClaimSubmitted {
        claim: Claim,
    },
    FigureResolved {
        figure: Figure,
        winners: Vec<Claim>,
    },
    GameFinished {
        game: GameNumber,
        settlement: Settlement,
    },
    NextGameOpened {
        game: GameNumber,
    },
    SessionClosed,
}
