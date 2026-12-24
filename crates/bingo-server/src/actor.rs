use std::collections::HashMap;
use std::sync::Arc;
use std::time::Duration;

use bingo_application::{
    AppError, Applied, Clock, DeviceToken, ExpiryPolicy, GameCode, JoinOutcome, Notice,
    ProbabilityResult, Role, SessionService, TokenGenerator, TokenHash,
};
use bingo_domain::WinProbabilityEstimator;
use bingo_protocol::{Command, ErrorCode, Event, JoinRequest, ServerMessage, SessionView};
use tokio::sync::{mpsc, oneshot};
use tokio::time::{Instant, MissedTickBehavior};

use crate::adapters::{SystemClock, SystemRandom};
use crate::directory::Directory;
use crate::journal::SqliteJournal;
use crate::rate_limit::Budget;

const MAILBOX_CAPACITY: usize = 256;
const OUTBOX_CAPACITY: usize = 512;
const EXPIRY_CHECK_INTERVAL: Duration = Duration::from_secs(5 * 60);
const MAX_CONNECTIONS_PER_DEVICE: usize = 10;
const COMMAND_BURST: u32 = 100;
const COMMANDS_PER_SECOND: u32 = 5;
const PROBABILITY_SIMULATIONS: u32 = 2_000;

/// How long a session must have been left alone to give its place to a new one on a full server.
const ABANDONED: ExpiryPolicy = ExpiryPolicy {
    inactive_millis: 60 * 60 * 1_000,
    unused_millis: 5 * 60 * 1_000,
    closed_retention_millis: 60 * 60 * 1_000,
};

pub type ConnectionId = u64;

#[derive(Debug)]
pub enum Outgoing {
    Message(Box<ServerMessage>),
    Close,
}

pub struct Joined {
    pub token: DeviceToken,
    pub outcome: JoinOutcome,
}

pub struct Connected {
    pub id: ConnectionId,
    pub view: SessionView,
}

enum ActorMessage {
    Join {
        request: JoinRequest,
        reply: oneshot::Sender<Result<Joined, AppError>>,
    },
    Connect {
        token: TokenHash,
        outbox: mpsc::Sender<Outgoing>,
        reply: oneshot::Sender<Result<Connected, AppError>>,
    },
    Command {
        connection: ConnectionId,
        request_id: u32,
        command: Command,
    },
    Disconnect {
        connection: ConnectionId,
    },
    Probabilities(ProbabilityResult),
    DeleteIfAbandoned {
        reply: oneshot::Sender<bool>,
    },
}

#[derive(Clone)]
pub struct SessionHandle {
    mailbox: mpsc::Sender<ActorMessage>,
}

impl SessionHandle {
    pub async fn join(&self, request: JoinRequest) -> Result<Joined, AppError> {
        let (reply, response) = oneshot::channel();
        self.send(ActorMessage::Join { request, reply }).await?;
        response.await.map_err(|_| AppError::InvalidCode)?
    }

    pub async fn connect(
        &self,
        token: TokenHash,
        outbox: mpsc::Sender<Outgoing>,
    ) -> Result<Connected, AppError> {
        let (reply, response) = oneshot::channel();
        self.send(ActorMessage::Connect {
            token,
            outbox,
            reply,
        })
        .await?;
        response.await.map_err(|_| AppError::InvalidToken)?
    }

    pub async fn command(&self, connection: ConnectionId, request_id: u32, command: Command) {
        let _ = self
            .mailbox
            .send(ActorMessage::Command {
                connection,
                request_id,
                command,
            })
            .await;
    }

    pub async fn disconnect(&self, connection: ConnectionId) {
        let _ = self
            .mailbox
            .send(ActorMessage::Disconnect { connection })
            .await;
    }

    pub async fn delete_if_abandoned(&self) -> bool {
        let (reply, response) = oneshot::channel();
        self.send(ActorMessage::DeleteIfAbandoned { reply })
            .await
            .is_ok()
            && response.await.unwrap_or(false)
    }

    async fn send(&self, message: ActorMessage) -> Result<(), AppError> {
        self.mailbox
            .send(message)
            .await
            .map_err(|_| AppError::InvalidCode)
    }
}

pub fn outbox() -> (mpsc::Sender<Outgoing>, mpsc::Receiver<Outgoing>) {
    mpsc::channel(OUTBOX_CAPACITY)
}

#[derive(Clone)]
pub struct ActorContext {
    pub journal: SqliteJournal,
    pub directory: Arc<Directory>,
    pub expiry: ExpiryPolicy,
    pub max_devices: usize,
}

struct Connection {
    token: TokenHash,
    role: Role,
    outbox: mpsc::Sender<Outgoing>,
}

struct SessionActor {
    code: GameCode,
    service: SessionService,
    context: ActorContext,
    connections: HashMap<ConnectionId, Connection>,
    next_connection: ConnectionId,
    random: SystemRandom,
    codes: SystemRandom,
    clock: SystemClock,
    estimator: Arc<WinProbabilityEstimator>,
    mailbox: mpsc::Sender<ActorMessage>,
    budgets: HashMap<TokenHash, Budget>,
    stopped: bool,
}

pub fn spawn(service: SessionService, context: ActorContext) -> SessionHandle {
    let (mailbox, inbox) = mpsc::channel(MAILBOX_CAPACITY);
    let actor = SessionActor {
        code: service.game_code().clone(),
        service,
        context,
        connections: HashMap::new(),
        next_connection: 0,
        random: SystemRandom::new(),
        codes: SystemRandom::new(),
        clock: SystemClock,
        estimator: Arc::new(WinProbabilityEstimator::new(PROBABILITY_SIMULATIONS)),
        mailbox: mailbox.clone(),
        budgets: HashMap::new(),
        stopped: false,
    };
    tokio::spawn(actor.run(inbox));
    SessionHandle { mailbox }
}

impl SessionActor {
    async fn run(mut self, mut inbox: mpsc::Receiver<ActorMessage>) {
        let mut expiry_check = tokio::time::interval(EXPIRY_CHECK_INTERVAL);
        expiry_check.set_missed_tick_behavior(MissedTickBehavior::Delay);
        while !self.stopped {
            let auto_draw_deadline = self.auto_draw_deadline();
            tokio::select! {
                message = inbox.recv() => match message {
                    Some(message) => self.handle(message).await,
                    None => break,
                },
                _ = sleep_until(auto_draw_deadline), if auto_draw_deadline.is_some() => {
                    self.auto_draw().await;
                }
                _ = expiry_check.tick() => {
                    self.delete_if_expired(self.context.expiry).await;
                }
            }
        }
    }

    async fn handle(&mut self, message: ActorMessage) {
        match message {
            ActorMessage::Join { request, reply } => {
                let _ = reply.send(self.join(request).await);
            }
            ActorMessage::Connect {
                token,
                outbox,
                reply,
            } => {
                let _ = reply.send(self.connect(token, outbox));
            }
            ActorMessage::Command {
                connection,
                request_id,
                command,
            } => self.command(connection, request_id, command).await,
            ActorMessage::Disconnect { connection } => self.disconnect(connection),
            ActorMessage::Probabilities(result) => self.probabilities(result),
            ActorMessage::DeleteIfAbandoned { reply } => {
                if !self.service.has_connections() {
                    self.delete_if_expired(ABANDONED).await;
                }
                let _ = reply.send(self.stopped);
            }
        }
    }

    async fn join(&mut self, request: JoinRequest) -> Result<Joined, AppError> {
        let token = self.random.token();
        let applied =
            self.service
                .join(&request, &token, self.context.max_devices, self.clock.now())?;
        let outcome = applied.value;
        let notices = applied.notices.clone();
        self.persist(applied.with_value(())).await?;
        self.context
            .directory
            .add_token(&self.code, token.hash())
            .await;
        self.broadcast(notices);
        tracing::info!(game = %self.code.as_str(), role = ?outcome.role, "device joined");
        Ok(Joined { token, outcome })
    }

    fn connect(
        &mut self,
        token: TokenHash,
        outbox: mpsc::Sender<Outgoing>,
    ) -> Result<Connected, AppError> {
        let role = self.service.role(&token)?;
        let view = self.service.view_for(&token)?;
        let notices = self.service.connect(&token, self.clock.now())?;
        self.make_room_for(&token);
        let id = self.next_connection;
        self.next_connection += 1;
        self.connections.insert(
            id,
            Connection {
                token,
                role,
                outbox,
            },
        );
        self.broadcast(notices);
        Ok(Connected { id, view })
    }

    fn make_room_for(&mut self, token: &TokenHash) {
        let open = || {
            self.connections
                .iter()
                .filter(|(_, connection)| connection.token == *token)
                .map(|(id, _)| *id)
        };
        if open().count() < MAX_CONNECTIONS_PER_DEVICE {
            return;
        }
        if let Some(oldest) = open().min() {
            self.drop_connection(oldest);
        }
    }

    fn drop_connection(&mut self, id: ConnectionId) {
        if let Some(connection) = self.connections.get(&id) {
            let _ = connection.outbox.try_send(Outgoing::Close);
        }
        self.disconnect(id);
    }

    fn disconnect(&mut self, connection: ConnectionId) {
        if let Some(connection) = self.connections.remove(&connection) {
            let notices = self.service.disconnect(&connection.token, self.clock.now());
            self.broadcast(notices);
        }
    }

    async fn command(&mut self, connection: ConnectionId, request_id: u32, command: Command) {
        let Some(token) = self.connections.get(&connection).map(|c| c.token.clone()) else {
            return;
        };
        let now = Instant::now().into_std();
        let within_budget = self
            .budgets
            .entry(token.clone())
            .or_insert_with(|| Budget::new(COMMAND_BURST, COMMANDS_PER_SECOND, now))
            .spend(now);
        if !within_budget {
            self.send_to(
                connection,
                ServerMessage::Rejected {
                    request_id: Some(request_id),
                    code: ErrorCode::RateLimited,
                    message: "too many commands, slow down".into(),
                },
            );
            return;
        }
        let result = self.service.execute(
            &token,
            command,
            &mut self.random,
            &mut self.codes,
            self.clock.now(),
        );
        let reply = match result {
            Ok(applied) => self.accept(applied, Some(connection), request_id).await,
            Err(error) => Err(error),
        };
        if let Err(error) = reply {
            self.reject(connection, request_id, &error);
        }
    }

    async fn auto_draw(&mut self) {
        match self
            .service
            .auto_draw_tick(&mut self.random, self.clock.now())
        {
            Ok(Some(applied)) => {
                if let Err(error) = self.accept(applied, None, 0).await {
                    tracing::warn!(game = %self.code.as_str(), %error, "automatic draw failed");
                }
            }
            Ok(None) => {}
            Err(error) => {
                tracing::warn!(game = %self.code.as_str(), %error, "automatic draw rejected");
            }
        }
    }

    async fn accept(
        &mut self,
        applied: Applied<()>,
        sender: Option<ConnectionId>,
        request_id: u32,
    ) -> Result<(), AppError> {
        let Applied {
            notices,
            resync,
            revoked,
            ..
        } = applied.clone();
        self.persist(applied).await?;
        if let Some(sender) = sender {
            self.send_to(sender, ServerMessage::Accepted { request_id });
        }
        let refresh_probabilities = notices.iter().any(|notice| {
            matches!(
                notice.event,
                Event::BallDrawn { .. }
                    | Event::FigureResolved { .. }
                    | Event::DrawingStarted { .. }
                    | Event::GameCorrected { .. }
            )
        });
        self.broadcast(notices);
        if resync {
            self.send_snapshots();
        }
        if !revoked.is_empty() {
            self.close_revoked(&revoked).await;
        }
        if refresh_probabilities {
            self.estimate_probabilities();
        }
        Ok(())
    }

    async fn persist(&mut self, applied: Applied<()>) -> Result<(), AppError> {
        let sequence = self.service.journal_length() - 1;
        match self
            .context
            .journal
            .append(&self.code, sequence, &applied.record)
            .await
        {
            Ok(()) => Ok(()),
            Err(error) => {
                tracing::error!(game = %self.code.as_str(), %error, "journal append failed");
                self.rebuild().await;
                Err(AppError::Storage)
            }
        }
    }

    async fn rebuild(&mut self) {
        let restored = match self.context.journal.load(&self.code).await {
            Ok(records) => SessionService::replay(&records),
            Err(error) => Err(AppError::Replay(error.to_string())),
        };
        match restored {
            Ok(mut service) => {
                let now = self.clock.now();
                for connection in self.connections.values() {
                    let _ = service.connect(&connection.token, now);
                }
                self.service = service;
                self.send_snapshots();
            }
            Err(error) => {
                tracing::error!(game = %self.code.as_str(), %error, "session rebuild failed");
                self.close_all();
                self.context.directory.remove(&self.code).await;
                self.stopped = true;
            }
        }
    }

    fn reject(&mut self, connection: ConnectionId, request_id: u32, error: &AppError) {
        self.send_to(
            connection,
            ServerMessage::Rejected {
                request_id: Some(request_id),
                code: error.code(),
                message: error.to_string(),
            },
        );
    }

    fn broadcast(&mut self, notices: Vec<Notice>) {
        for notice in notices {
            let recipients: Vec<ConnectionId> = self
                .connections
                .iter()
                .filter(|(_, connection)| notice.audience.includes(connection.role))
                .map(|(id, _)| *id)
                .collect();
            for id in recipients {
                self.send_to(
                    id,
                    ServerMessage::Event {
                        event: notice.event.clone(),
                    },
                );
            }
        }
    }

    fn send_to_displays(&mut self, message: ServerMessage) {
        let ids: Vec<ConnectionId> = self
            .connections
            .iter()
            .filter(|(_, connection)| connection.role == Role::Display)
            .map(|(id, _)| *id)
            .collect();
        for id in ids {
            self.send_to(id, message.clone());
        }
    }

    fn send_snapshots(&mut self) {
        let snapshots: Vec<(ConnectionId, SessionView)> = self
            .connections
            .iter()
            .filter_map(|(id, connection)| {
                self.service
                    .view_for(&connection.token)
                    .ok()
                    .map(|view| (*id, view))
            })
            .collect();
        for (id, view) in snapshots {
            self.send_to(
                id,
                ServerMessage::Snapshot {
                    view: Box::new(view),
                },
            );
        }
    }

    fn send_to(&mut self, id: ConnectionId, message: ServerMessage) {
        let Some(connection) = self.connections.get(&id) else {
            return;
        };
        if connection
            .outbox
            .try_send(Outgoing::Message(Box::new(message)))
            .is_err()
        {
            tracing::warn!(game = %self.code.as_str(), "dropping a connection that cannot keep up");
            self.drop_connection(id);
        }
    }

    async fn close_revoked(&mut self, revoked: &[TokenHash]) {
        let ids: Vec<ConnectionId> = self
            .connections
            .iter()
            .filter(|(_, connection)| revoked.contains(&connection.token))
            .map(|(id, _)| *id)
            .collect();
        for id in ids {
            if let Some(connection) = self.connections.remove(&id) {
                let _ = connection.outbox.try_send(Outgoing::Close);
                self.service.disconnect(&connection.token, self.clock.now());
            }
        }
        self.budgets.retain(|token, _| !revoked.contains(token));
        self.context.directory.revoke_tokens(revoked).await;
    }

    fn close_all(&mut self) {
        for (_, connection) in self.connections.drain() {
            let _ = connection.outbox.try_send(Outgoing::Close);
        }
    }

    fn estimate_probabilities(&self) {
        let Some(job) = self.service.probability_job() else {
            return;
        };
        let estimator = Arc::clone(&self.estimator);
        let mailbox = self.mailbox.clone();
        tokio::task::spawn_blocking(move || {
            if let Some(result) = job.run(&estimator, &mut SystemRandom::new()) {
                let _ = mailbox.blocking_send(ActorMessage::Probabilities(result));
            }
        });
    }

    fn probabilities(&mut self, result: ProbabilityResult) {
        let (game, after_ball, probabilities) =
            (result.game, result.after_ball, result.view.clone());
        if self.service.accept_probabilities(result) {
            self.send_to_displays(ServerMessage::Probabilities {
                game,
                after_ball,
                probabilities,
            });
        }
    }

    fn auto_draw_deadline(&self) -> Option<Instant> {
        let at = self.service.next_auto_draw_at()?;
        let wait = at.millis().saturating_sub(self.clock.now().millis());
        Some(Instant::now() + Duration::from_millis(wait))
    }

    async fn delete_if_expired(&mut self, policy: ExpiryPolicy) {
        if !self.service.is_expired(self.clock.now(), policy) {
            return;
        }
        if let Err(error) = self.context.journal.delete(&self.code).await {
            tracing::error!(game = %self.code.as_str(), %error, "could not delete expired session");
            return;
        }
        self.close_all();
        self.context.directory.remove(&self.code).await;
        tracing::info!(game = %self.code.as_str(), "expired session deleted");
        self.stopped = true;
    }
}

async fn sleep_until(deadline: Option<Instant>) {
    match deadline {
        Some(deadline) => tokio::time::sleep_until(deadline).await,
        None => std::future::pending().await,
    }
}

pub fn rejection(error: &AppError) -> ServerMessage {
    ServerMessage::Rejected {
        request_id: None,
        code: error.code(),
        message: error.to_string(),
    }
}

pub fn protocol_rejection(code: ErrorCode, message: &str) -> ServerMessage {
    ServerMessage::Rejected {
        request_id: None,
        code,
        message: message.to_owned(),
    }
}
