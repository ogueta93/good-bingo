use std::collections::HashMap;

use bingo_application::{GameCode, SessionRegistry, TokenHash};
use tokio::sync::{Mutex, MutexGuard};

use crate::actor::SessionHandle;

pub struct Directory {
    state: Mutex<DirectoryState>,
}

pub struct DirectoryState {
    pub registry: SessionRegistry,
    handles: HashMap<GameCode, SessionHandle>,
}

impl Directory {
    pub fn new(max_sessions: usize) -> Self {
        Self {
            state: Mutex::new(DirectoryState {
                registry: SessionRegistry::new(max_sessions),
                handles: HashMap::new(),
            }),
        }
    }

    pub async fn lock(&self) -> MutexGuard<'_, DirectoryState> {
        self.state.lock().await
    }

    /// When the server is full, deletes one session that nobody seems to use any more.
    pub async fn make_room(&self) {
        let candidates: Vec<SessionHandle> = {
            let state = self.state.lock().await;
            if state.registry.ensure_capacity().is_ok() {
                return;
            }
            state.handles.values().cloned().collect()
        };
        for session in candidates {
            if session.delete_if_abandoned().await {
                return;
            }
        }
    }

    pub async fn by_code(&self, code: &GameCode) -> Option<SessionHandle> {
        self.state.lock().await.handles.get(code).cloned()
    }

    pub async fn by_token(&self, token: &TokenHash) -> Option<SessionHandle> {
        let state = self.state.lock().await;
        let code = state.registry.session_of(token)?;
        state.handles.get(code).cloned()
    }

    pub async fn add_token(&self, code: &GameCode, token: TokenHash) {
        self.state.lock().await.registry.add_token(code, token);
    }

    pub async fn revoke_tokens(&self, tokens: &[TokenHash]) {
        self.state.lock().await.registry.revoke_tokens(tokens);
    }

    pub async fn remove(&self, code: &GameCode) {
        let mut state = self.state.lock().await;
        state.registry.remove(code);
        state.handles.remove(code);
    }
}

impl DirectoryState {
    pub fn insert(
        &mut self,
        code: GameCode,
        tokens: impl IntoIterator<Item = TokenHash>,
        handle: SessionHandle,
    ) {
        self.registry.register(code.clone(), tokens);
        self.handles.insert(code, handle);
    }
}
