use thiserror::Error;

use crate::card::CardError;
use crate::values::{CardId, PlayerId, ValueError};

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum SessionError {
    #[error(transparent)]
    InvalidValue(#[from] ValueError),
    #[error(transparent)]
    InvalidCard(#[from] CardError),
    #[error("card price must be greater than zero")]
    InvalidPrice,
    #[error("line and bingo percentages add up to more than 100")]
    InvalidDistribution,
    #[error("the number of series must be at least 1")]
    InvalidSeriesCount,
    #[error("the operation is not allowed in the current session state")]
    InvalidSessionState,
    #[error("the session is closed")]
    SessionClosed,
    #[error("card selection is closed")]
    SelectionClosed,
    #[error("player {0:?} is not part of the session")]
    UnknownPlayer(PlayerId),
    #[error("card {0:?} does not exist")]
    UnknownCard(CardId),
    #[error("card {0:?} is not available")]
    CardUnavailable(CardId),
    #[error("quick pick must request at least one card")]
    InvalidQuickPickCount,
    #[error("{requested} cards requested but only {available} are available")]
    NotEnoughAvailableCards { requested: usize, available: usize },
    #[error("a player cannot hold more than 24 cards")]
    CardLimitExceeded,
    #[error("card {0:?} is not held by this player")]
    CardNotOwned(CardId),
    #[error("a card with the same numbers is already held by a player")]
    CardHeld,
    #[error("the series could not be generated")]
    SeriesGenerationFailed,
    #[error("no card is held by any player")]
    NoCardsSold,
    #[error("the drum is empty")]
    DrumEmpty,
    #[error("the game is paused")]
    GamePaused,
    #[error("no ball can be drawn while claims are waiting for review")]
    ClaimsPending,
    #[error("the number is not on the card")]
    NumberNotOnCard,
    #[error("cards held on paper are marked on paper")]
    PhysicalCardNotMarkable,
    #[error("card {0:?} is waiting for its claim to be checked")]
    CardUnderReview(CardId),
    #[error("only the host can claim for a card held on paper")]
    HostOnlyClaim,
    #[error("the figure is already resolved")]
    FigureClosed,
    #[error("at least one winner must be selected")]
    NoWinnersSelected,
    #[error("the selected claim is not a pending claim of this figure")]
    InvalidClaim,
    #[error("the selected claim does not have the figure complete")]
    ClaimNotCorrect,
    #[error("bingo can only be claimed once the line is resolved")]
    LineStillOpen,
    #[error("a player name must have between 1 and 20 characters")]
    InvalidName,
    #[error("the name is already used by another player")]
    NameTaken,
    #[error("player {0:?} is not resting")]
    PlayerNotResting(PlayerId),
    #[error("player {0:?} has paid and cannot change their cards")]
    PlayerPaid(PlayerId),
    #[error("player {0:?} has no cards to pay for")]
    NothingToPay(PlayerId),
    #[error("a resting player does not pay")]
    PlayerResting(PlayerId),
    #[error("no player has paid for this game")]
    NoPlayersPaid,
    #[error("card {0:?} cannot win that figure in this game")]
    InvalidWinner(CardId),
}
