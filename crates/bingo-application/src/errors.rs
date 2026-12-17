use bingo_domain::SessionError;
use bingo_protocol::ErrorCode;
use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum AppError {
    #[error(transparent)]
    Domain(#[from] SessionError),
    #[error("the code is not valid")]
    InvalidCode,
    #[error("the card layout must have 3 rows of 9 cells")]
    InvalidLayout,
    #[error("the nickname must have between 1 and 20 characters")]
    InvalidNickname,
    #[error("the nickname is already taken")]
    NicknameTaken,
    #[error("the auto-draw interval must be between 3 and 60 seconds")]
    InvalidInterval,
    #[error("this device is not allowed to perform the action")]
    Forbidden,
    #[error("the device token is not valid")]
    InvalidToken,
    #[error("the server cannot host more sessions")]
    ServerFull,
    #[error("the session cannot accept more devices")]
    SessionFull,
    #[error("the session could not be stored")]
    Storage,
    #[error("the session journal could not be replayed: {0}")]
    Replay(String),
}

impl AppError {
    pub fn code(&self) -> ErrorCode {
        match self {
            AppError::Domain(error) => domain_code(error),
            AppError::InvalidCode => ErrorCode::InvalidCode,
            AppError::InvalidLayout => ErrorCode::InvalidLayout,
            AppError::InvalidNickname => ErrorCode::InvalidNickname,
            AppError::NicknameTaken => ErrorCode::NicknameTaken,
            AppError::InvalidInterval => ErrorCode::InvalidInterval,
            AppError::Forbidden => ErrorCode::Forbidden,
            AppError::InvalidToken => ErrorCode::InvalidToken,
            AppError::ServerFull => ErrorCode::ServerFull,
            AppError::SessionFull => ErrorCode::SessionFull,
            AppError::Storage => ErrorCode::StorageError,
            AppError::Replay(_) => ErrorCode::InternalError,
        }
    }
}

fn domain_code(error: &SessionError) -> ErrorCode {
    match error {
        SessionError::InvalidValue(_) => ErrorCode::InvalidValue,
        SessionError::InvalidCard(_) => ErrorCode::InvalidCard,
        SessionError::InvalidPrice => ErrorCode::InvalidPrice,
        SessionError::InvalidDistribution => ErrorCode::InvalidDistribution,
        SessionError::InvalidSeriesCount => ErrorCode::InvalidSeriesCount,
        SessionError::InvalidSessionState => ErrorCode::InvalidSessionState,
        SessionError::SessionClosed => ErrorCode::SessionClosed,
        SessionError::SelectionClosed => ErrorCode::SelectionClosed,
        SessionError::UnknownPlayer(_) => ErrorCode::UnknownPlayer,
        SessionError::UnknownCard(_) => ErrorCode::UnknownCard,
        SessionError::CardUnavailable(_) => ErrorCode::CardUnavailable,
        SessionError::InvalidQuickPickCount => ErrorCode::InvalidQuickPickCount,
        SessionError::NotEnoughAvailableCards { .. } => ErrorCode::NotEnoughAvailableCards,
        SessionError::CardLimitExceeded => ErrorCode::CardLimitExceeded,
        SessionError::CardNotOwned(_) => ErrorCode::CardNotOwned,
        SessionError::DuplicateCard => ErrorCode::DuplicateCard,
        SessionError::SeriesGenerationFailed => ErrorCode::SeriesGenerationFailed,
        SessionError::NoCardsSold => ErrorCode::NoCardsSold,
        SessionError::DrumEmpty => ErrorCode::DrumEmpty,
        SessionError::GamePaused => ErrorCode::GamePaused,
        SessionError::GameNotPaused => ErrorCode::GameNotPaused,
        SessionError::NumberNotDrawn => ErrorCode::NumberNotDrawn,
        SessionError::NumberNotOnCard => ErrorCode::NumberNotOnCard,
        SessionError::PhysicalCardNotMarkable => ErrorCode::PhysicalCardNotMarkable,
        SessionError::HostOnlyClaim => ErrorCode::HostOnlyClaim,
        SessionError::FigureClosed => ErrorCode::FigureClosed,
        SessionError::NoWinnersSelected => ErrorCode::NoWinnersSelected,
        SessionError::InvalidClaim => ErrorCode::InvalidClaim,
    }
}
