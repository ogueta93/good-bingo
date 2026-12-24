use std::collections::BTreeMap;
use std::fmt;

use crate::errors::SessionError;
use crate::values::PlayerId;

const MAX_NAME_LENGTH: usize = 14;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlayerName(String);

impl PlayerName {
    pub fn parse(input: &str) -> Result<Self, SessionError> {
        let trimmed = input.trim();
        let length = trimmed.chars().count();
        if length == 0 || length > MAX_NAME_LENGTH {
            return Err(SessionError::InvalidName);
        }
        Ok(Self(trimmed.to_owned()))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }

    fn matches(&self, other: &PlayerName) -> bool {
        self.0.to_lowercase() == other.0.to_lowercase()
    }
}

impl fmt::Display for PlayerName {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlayerStatus {
    Active,
    Resting,
    Left,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum CardStyle {
    #[default]
    NeonSign,
    Marquee,
    SlotMachine,
    Arcade,
    DeckOfCards,
    VipTicket,
    Synthwave,
    LuckyTable,
    VipJewel,
    Roulette,
    Jukebox,
    Cabaret,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Player {
    pub id: PlayerId,
    pub name: PlayerName,
    pub status: PlayerStatus,
    pub card_style: CardStyle,
}

impl Player {
    pub fn is_present(&self) -> bool {
        self.status != PlayerStatus::Left
    }

    pub fn is_resting(&self) -> bool {
        self.status == PlayerStatus::Resting
    }
}

#[derive(Debug, Clone, Default)]
pub(crate) struct Roster {
    players: BTreeMap<PlayerId, Player>,
}

impl Roster {
    pub fn add(&mut self, name: &str) -> Result<PlayerId, SessionError> {
        let name = self.available_name(name, None)?;
        let id = PlayerId::new(self.players.len() as u32 + 1);
        self.players.insert(
            id,
            Player {
                id,
                name,
                status: PlayerStatus::Active,
                card_style: CardStyle::default(),
            },
        );
        Ok(id)
    }

    pub fn rename(&mut self, id: PlayerId, name: &str) -> Result<(), SessionError> {
        self.present(id)?;
        let name = self.available_name(name, Some(id))?;
        self.update(id, |player| player.name = name);
        Ok(())
    }

    pub fn set_status(&mut self, id: PlayerId, status: PlayerStatus) -> Result<(), SessionError> {
        self.present(id)?;
        self.update(id, |player| player.status = status);
        Ok(())
    }

    pub fn set_card_style(&mut self, id: PlayerId, style: CardStyle) -> Result<(), SessionError> {
        self.present(id)?;
        self.update(id, |player| player.card_style = style);
        Ok(())
    }

    pub fn present(&self, id: PlayerId) -> Result<&Player, SessionError> {
        self.players
            .get(&id)
            .filter(|player| player.is_present())
            .ok_or(SessionError::UnknownPlayer(id))
    }

    pub fn any(&self, id: PlayerId) -> Option<&Player> {
        self.players.get(&id)
    }

    pub fn is_empty(&self) -> bool {
        self.players.is_empty()
    }

    pub fn all_present(&self) -> impl Iterator<Item = &Player> {
        self.players.values().filter(|player| player.is_present())
    }

    fn available_name(
        &self,
        input: &str,
        renamed: Option<PlayerId>,
    ) -> Result<PlayerName, SessionError> {
        let name = PlayerName::parse(input)?;
        let taken = self
            .all_present()
            .any(|player| Some(player.id) != renamed && player.name.matches(&name));
        if taken {
            return Err(SessionError::NameTaken);
        }
        Ok(name)
    }

    fn update(&mut self, id: PlayerId, change: impl FnOnce(&mut Player)) {
        if let Some(player) = self.players.get_mut(&id) {
            change(player);
        }
    }
}
