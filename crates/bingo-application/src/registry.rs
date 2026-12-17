use std::collections::{HashMap, HashSet};

use crate::access::{GameCode, TokenHash};
use crate::errors::AppError;
use crate::ports::CodeGenerator;

#[derive(Debug, Default)]
pub struct SessionRegistry {
    sessions: HashSet<GameCode>,
    tokens: HashMap<TokenHash, GameCode>,
    max_sessions: usize,
}

impl SessionRegistry {
    pub fn new(max_sessions: usize) -> Self {
        Self {
            max_sessions,
            ..Self::default()
        }
    }

    pub fn ensure_capacity(&self) -> Result<(), AppError> {
        if self.sessions.len() >= self.max_sessions {
            Err(AppError::ServerFull)
        } else {
            Ok(())
        }
    }

    pub fn unused_code(&self, codes: &mut dyn CodeGenerator) -> GameCode {
        loop {
            let code = codes.game_code();
            if !self.sessions.contains(&code) {
                return code;
            }
        }
    }

    pub fn register(&mut self, code: GameCode, tokens: impl IntoIterator<Item = TokenHash>) {
        for token in tokens {
            self.tokens.insert(token, code.clone());
        }
        self.sessions.insert(code);
    }

    pub fn add_token(&mut self, code: &GameCode, token: TokenHash) {
        self.tokens.insert(token, code.clone());
    }

    pub fn revoke_tokens(&mut self, tokens: &[TokenHash]) {
        for token in tokens {
            self.tokens.remove(token);
        }
    }

    pub fn contains(&self, code: &GameCode) -> bool {
        self.sessions.contains(code)
    }

    pub fn session_of(&self, token: &TokenHash) -> Option<&GameCode> {
        self.tokens.get(token)
    }

    pub fn remove(&mut self, code: &GameCode) {
        self.sessions.remove(code);
        self.tokens.retain(|_, session| session != code);
    }

    pub fn len(&self) -> usize {
        self.sessions.len()
    }

    pub fn is_empty(&self) -> bool {
        self.sessions.is_empty()
    }
}
