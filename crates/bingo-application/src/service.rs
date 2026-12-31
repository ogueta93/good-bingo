use std::collections::{BTreeSet, HashMap};

use bingo_domain::{
    BallNumber, COLUMNS, CardId, CardLayout, CardState, ClaimId, GamePhase, Money, PlayerId, ROWS,
    RandomSource, Session, SessionConfig, SessionError, SessionEvent,
};
use bingo_protocol::{
    Command, CreateSessionRequest, Event, JoinRequest, JoinRole, Layout, LinkCodeView,
    ProbabilitiesView,
};

use crate::access::{DeviceToken, GameCode, HostCode, LinkCode, Role, TokenHash};
use crate::auto_draw::AutoDraw;
use crate::errors::AppError;
use crate::journal::{JOURNAL_VERSION, JournalRecord, RecordedCommand, RecordedRole};
use crate::notices::Notice;
use crate::ports::{CodeGenerator, Timestamp};
use crate::probability::{ProbabilityJob, ProbabilityResult};
use crate::random::{RecordingRandom, ReplayRandom};
use crate::views::{domain_card_style, domain_currency, domain_figure};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ExpiryPolicy {
    pub inactive_millis: u64,
    pub unused_millis: u64,
    pub closed_retention_millis: u64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Applied<T> {
    pub value: T,
    pub notices: Vec<Notice>,
    pub record: JournalRecord,
    pub resync: bool,
    pub revoked: Vec<TokenHash>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct JoinOutcome {
    pub role: Role,
    pub player: Option<PlayerId>,
}

#[derive(Debug, Default)]
struct Effect {
    notices: Vec<Notice>,
    resync: bool,
    revoked: Vec<TokenHash>,
}

struct NoRandom;

impl RandomSource for NoRandom {
    fn next_below(&mut self, _upper: usize) -> usize {
        0
    }
}

#[derive(Debug, Clone)]
pub struct SessionService {
    pub(crate) game_code: GameCode,
    pub(crate) host_code: HostCode,
    pub(crate) session: Session,
    pub(crate) auto_draw: AutoDraw,
    pub(crate) player_stage_visible: bool,
    pub(crate) probabilities: Option<ProbabilitiesView>,
    devices: HashMap<TokenHash, Role>,
    link_codes: HashMap<PlayerId, LinkCode>,
    connections: HashMap<TokenHash, u32>,
    last_activity: Timestamp,
    closed_at: Option<Timestamp>,
    journal_length: u64,
}

impl SessionService {
    pub fn create<R: RandomSource + ?Sized>(
        request: &CreateSessionRequest,
        game_code: GameCode,
        host_code: HostCode,
        host_token: &DeviceToken,
        random: &mut R,
        now: Timestamp,
    ) -> Result<(Self, JournalRecord), AppError> {
        let command = RecordedCommand::Create {
            price_cents: request.price_cents,
            line_percentage: request.line_percentage,
            bingo_percentage: request.bingo_percentage,
            series: request.series,
            currency: request.currency,
            rounding: request.rounding,
            game_code,
            host_code,
            host_token: host_token.hash(),
        };
        let mut recording = RecordingRandom::new(random);
        let mut service = Self::from_create(&command, &mut recording, now)?;
        service.journal_length = 1;
        let record = JournalRecord {
            version: JOURNAL_VERSION,
            at: now,
            command,
            random: recording.into_recorded(),
        };
        Ok((service, record))
    }

    pub fn replay(records: &[JournalRecord]) -> Result<Self, AppError> {
        let (first, rest) = records
            .split_first()
            .ok_or_else(|| AppError::Replay("the journal is empty".into()))?;
        ensure_version(first)?;
        let mut random = ReplayRandom::new(first.random.clone());
        let mut service = Self::from_create(&first.command, &mut random, first.at)?;
        ensure_consumed(random, 0)?;

        for (index, record) in rest.iter().enumerate() {
            ensure_version(record)?;
            let mut random = ReplayRandom::new(record.random.clone());
            service
                .apply(&record.command, &mut random, record.at)
                .map_err(|error| AppError::Replay(format!("record {}: {error}", index + 1)))?;
            ensure_consumed(random, index + 1)?;
        }

        service.journal_length = records.len() as u64;
        service.auto_draw = AutoDraw::default();
        service.connections.clear();
        Ok(service)
    }

    pub fn join(
        &mut self,
        request: &JoinRequest,
        token: &DeviceToken,
        max_devices: usize,
        now: Timestamp,
    ) -> Result<Applied<JoinOutcome>, AppError> {
        if self.session.is_closed() {
            return Err(SessionError::SessionClosed.into());
        }
        if self.devices.len() >= max_devices {
            return Err(AppError::SessionFull);
        }
        let hash = token.hash();
        let command = RecordedCommand::Join {
            token: hash.clone(),
            role: self.recorded_role(request)?,
        };
        let applied = self.commit(command, &mut NoRandom, now)?;
        let role = self.role(&hash)?;
        let player = match role {
            Role::Player(player) => Some(player),
            _ => None,
        };
        Ok(applied.with_value(JoinOutcome { role, player }))
    }

    fn recorded_role(&self, request: &JoinRequest) -> Result<RecordedRole, AppError> {
        Ok(match request.role {
            JoinRole::Display => RecordedRole::Display,
            JoinRole::Host => {
                let given = HostCode::parse(request.host_code.as_deref().unwrap_or_default())?;
                if given != self.host_code {
                    return Err(AppError::InvalidCode);
                }
                RecordedRole::Host
            }
            JoinRole::Player => match &request.link_code {
                Some(code) => {
                    let code = LinkCode::parse(code)?;
                    let player = self
                        .link_codes
                        .iter()
                        .find(|(_, pending)| **pending == code)
                        .map(|(player, _)| *player)
                        .ok_or(AppError::InvalidCode)?;
                    RecordedRole::Linked {
                        player: player.value(),
                        code,
                    }
                }
                None => RecordedRole::Player {
                    nickname: request.nickname.clone().unwrap_or_default(),
                },
            },
        })
    }

    pub fn execute<R: RandomSource + ?Sized>(
        &mut self,
        token: &TokenHash,
        command: Command,
        random: &mut R,
        codes: &mut dyn CodeGenerator,
        now: Timestamp,
    ) -> Result<Applied<()>, AppError> {
        let role = self.role(token)?;
        let recorded = match command {
            Command::RegenerateHostCode if role == Role::Host => {
                RecordedCommand::RegenerateHostCode {
                    token: token.clone(),
                    host_code: codes.host_code(),
                }
            }
            Command::RegenerateHostCode => return Err(AppError::Forbidden),
            Command::GenerateLinkCode { player } if role == Role::Host => {
                RecordedCommand::GenerateLinkCode {
                    token: token.clone(),
                    player,
                    code: codes.link_code(),
                }
            }
            Command::GenerateLinkCode { .. } => return Err(AppError::Forbidden),
            command @ Command::Claim { .. } if self.claim_pauses_auto_draw() => {
                RecordedCommand::ClaimPausingAutoDraw {
                    token: token.clone(),
                    command,
                }
            }
            command => RecordedCommand::Device {
                token: token.clone(),
                command,
            },
        };
        self.commit(recorded, random, now)
    }

    pub fn auto_draw_tick<R: RandomSource + ?Sized>(
        &mut self,
        random: &mut R,
        now: Timestamp,
    ) -> Result<Option<Applied<()>>, AppError> {
        if !self.auto_draw.is_due(now)
            || self.session.game_phase() != GamePhase::Drawing
            || self.session.has_pending_claims()
        {
            return Ok(None);
        }
        self.commit(RecordedCommand::AutoDrawTick, random, now)
            .map(Some)
    }

    pub fn connect(&mut self, token: &TokenHash, now: Timestamp) -> Result<Vec<Notice>, AppError> {
        let role = self.role(token)?;
        let was_connected = self.role_connected(role);
        *self.connections.entry(token.clone()).or_default() += 1;
        self.last_activity = now;
        Ok(self.connection_notice(role, was_connected))
    }

    pub fn disconnect(&mut self, token: &TokenHash, now: Timestamp) -> Vec<Notice> {
        let Ok(role) = self.role(token) else {
            return Vec::new();
        };
        let was_connected = self.role_connected(role);
        if let Some(count) = self.connections.get_mut(token) {
            *count = count.saturating_sub(1);
            if *count == 0 {
                self.connections.remove(token);
            }
        }
        self.last_activity = now;
        self.connection_notice(role, was_connected)
    }

    pub fn role(&self, token: &TokenHash) -> Result<Role, AppError> {
        self.devices
            .get(token)
            .copied()
            .ok_or(AppError::InvalidToken)
    }

    pub fn device_tokens(&self) -> impl Iterator<Item = &TokenHash> {
        self.devices.keys()
    }

    pub fn game_code(&self) -> &GameCode {
        &self.game_code
    }

    pub fn session(&self) -> &Session {
        &self.session
    }

    pub fn journal_length(&self) -> u64 {
        self.journal_length
    }

    pub fn next_auto_draw_at(&self) -> Option<Timestamp> {
        self.auto_draw.next_draw_at()
    }

    pub fn has_connections(&self) -> bool {
        !self.connections.is_empty()
    }

    pub fn is_expired(&self, now: Timestamp, policy: ExpiryPolicy) -> bool {
        match self.closed_at {
            Some(closed_at) => now.millis_since(closed_at) >= policy.closed_retention_millis,
            None => {
                let allowed = if self.session.has_ever_had_players() {
                    policy.inactive_millis
                } else {
                    policy.unused_millis.min(policy.inactive_millis)
                };
                !self.has_connections() && now.millis_since(self.last_activity) >= allowed
            }
        }
    }

    pub fn probability_job(&self) -> Option<ProbabilityJob> {
        self.in_play()
            .then(|| ProbabilityJob::new(self.session.clone()))
    }

    pub fn accept_probabilities(&mut self, result: ProbabilityResult) -> bool {
        let current = self.in_play()
            && result.game == self.session.game_number().value()
            && result.after_ball == self.session.drum().position().value();
        if current {
            self.probabilities = Some(result.view);
        }
        current
    }

    fn in_play(&self) -> bool {
        matches!(
            self.session.game_phase(),
            GamePhase::Drawing | GamePhase::Paused
        )
    }

    pub(crate) fn is_player_connected(&self, player: PlayerId) -> bool {
        self.role_connected(Role::Player(player))
    }

    fn commit<R: RandomSource + ?Sized>(
        &mut self,
        command: RecordedCommand,
        random: &mut R,
        now: Timestamp,
    ) -> Result<Applied<()>, AppError> {
        let mut recording = RecordingRandom::new(random);
        let effect = self.apply(&command, &mut recording, now)?;
        self.journal_length += 1;
        Ok(Applied {
            value: (),
            notices: effect.notices,
            record: JournalRecord {
                version: JOURNAL_VERSION,
                at: now,
                command,
                random: recording.into_recorded(),
            },
            resync: effect.resync,
            revoked: effect.revoked,
        })
    }

    fn from_create(
        command: &RecordedCommand,
        random: &mut dyn RandomSource,
        now: Timestamp,
    ) -> Result<Self, AppError> {
        let RecordedCommand::Create {
            price_cents,
            line_percentage,
            bingo_percentage,
            series,
            currency,
            rounding,
            game_code,
            host_code,
            host_token,
        } = command
        else {
            return Err(AppError::Replay(
                "the journal must start with the session creation".into(),
            ));
        };
        let config = SessionConfig::new(
            Money::from_cents(u64::from(*price_cents)),
            *line_percentage,
            *bingo_percentage,
        )?
        .with_currency(domain_currency(*currency))
        .with_rounding(*rounding);
        let session = Session::create(config, *series, random)?.value;
        Ok(Self {
            game_code: game_code.clone(),
            host_code: host_code.clone(),
            session,
            auto_draw: AutoDraw::default(),
            player_stage_visible: true,
            probabilities: None,
            devices: HashMap::from([(host_token.clone(), Role::Host)]),
            link_codes: HashMap::new(),
            connections: HashMap::new(),
            last_activity: now,
            closed_at: None,
            journal_length: 0,
        })
    }

    fn apply(
        &mut self,
        command: &RecordedCommand,
        random: &mut dyn RandomSource,
        now: Timestamp,
    ) -> Result<Effect, AppError> {
        let auto_draw_before = self.auto_draw;
        let mut effect = match command {
            RecordedCommand::Create { .. } => {
                return Err(AppError::Replay("the session is already created".into()));
            }
            RecordedCommand::Join { token, role } => self.apply_join(token, role)?,
            RecordedCommand::Device { token, command } => {
                let role = self.role(token)?;
                self.run(role, command, random)?
            }
            RecordedCommand::RegenerateHostCode { token, host_code } => {
                self.apply_regenerate(token, host_code)?
            }
            RecordedCommand::GenerateLinkCode {
                token,
                player,
                code,
            } => self.apply_link_code(token, PlayerId::new(*player), code)?,
            RecordedCommand::ClaimPausingAutoDraw { token, command } => {
                let role = self.role(token)?;
                let mut effect = self.run(role, command, random)?;
                let paused = self.session.pause()?.events;
                effect.notices.extend(self.notices_for(&paused));
                effect
            }
            RecordedCommand::AutoDrawTick => {
                let events = self.session.draw(random)?.events;
                self.effect_of(&events)
            }
        };

        self.last_activity = now;
        if self.session.is_closed() && self.closed_at.is_none() {
            self.closed_at = Some(now);
        }
        if !self.in_play() {
            self.probabilities = None;
        }
        self.refresh_auto_draw(auto_draw_before, &mut effect, now);
        Ok(effect)
    }

    fn apply_join(&mut self, token: &TokenHash, role: &RecordedRole) -> Result<Effect, AppError> {
        if self.devices.contains_key(token) {
            return Err(AppError::InvalidToken);
        }
        let effect = match role {
            RecordedRole::Display => {
                self.devices.insert(token.clone(), Role::Display);
                Effect::default()
            }
            RecordedRole::Host => {
                self.devices.insert(token.clone(), Role::Host);
                Effect::default()
            }
            RecordedRole::Player { nickname } => {
                let outcome = self.session.join(nickname)?;
                self.devices
                    .insert(token.clone(), Role::Player(outcome.value));
                self.effect_of(&outcome.events)
            }
            RecordedRole::Linked { player, code } => {
                let player = PlayerId::new(*player);
                if self.link_codes.get(&player) != Some(code) {
                    return Err(AppError::InvalidCode);
                }
                self.link_codes.remove(&player);
                self.devices.insert(token.clone(), Role::Player(player));
                Effect {
                    notices: vec![Notice::all(Event::PlayerLinked {
                        player: player.value(),
                    })],
                    ..Effect::default()
                }
            }
        };
        Ok(effect)
    }

    fn apply_link_code(
        &mut self,
        token: &TokenHash,
        player: PlayerId,
        code: &LinkCode,
    ) -> Result<Effect, AppError> {
        if self.role(token)? != Role::Host {
            return Err(AppError::Forbidden);
        }
        if !self.session.players().any(|present| present.id == player) {
            return Err(SessionError::UnknownPlayer(player).into());
        }
        self.link_codes.insert(player, code.clone());
        Ok(Effect {
            notices: vec![Notice::hosts(Event::LinkCodeGenerated {
                link: LinkCodeView {
                    player: player.value(),
                    code: code.as_str().to_owned(),
                },
            })],
            ..Effect::default()
        })
    }

    fn apply_regenerate(
        &mut self,
        token: &TokenHash,
        host_code: &HostCode,
    ) -> Result<Effect, AppError> {
        if self.role(token)? != Role::Host {
            return Err(AppError::Forbidden);
        }
        self.host_code = host_code.clone();
        let revoked: Vec<TokenHash> = self
            .devices
            .iter()
            .filter(|(other, role)| **role == Role::Host && *other != token)
            .map(|(other, _)| other.clone())
            .collect();
        for other in &revoked {
            self.devices.remove(other);
            self.connections.remove(other);
        }
        Ok(Effect {
            notices: vec![Notice::hosts(Event::HostCodeChanged {
                host_code: host_code.as_str().to_owned(),
            })],
            resync: false,
            revoked,
        })
    }

    fn run(
        &mut self,
        role: Role,
        command: &Command,
        random: &mut dyn RandomSource,
    ) -> Result<Effect, AppError> {
        let events = match (role, command) {
            (
                Role::Host,
                Command::ChangeConfiguration {
                    price_cents,
                    line_percentage,
                    bingo_percentage,
                    currency,
                    rounding,
                },
            ) => {
                let config = SessionConfig::new(
                    Money::from_cents(u64::from(*price_cents)),
                    *line_percentage,
                    *bingo_percentage,
                )?
                .with_currency(domain_currency(*currency))
                .with_rounding(*rounding);
                self.session.change_configuration(config)?.events
            }
            (Role::Host, Command::SetExtraPot { amount_cents }) => {
                self.session
                    .set_extra_pot(Money::from_cents(u64::from(*amount_cents)))?
                    .events
            }
            (Role::Host, Command::AddSeries { count }) => {
                self.session.add_series(*count, random)?.events
            }
            (Role::Host, Command::RegisterPhysicalCard { player, layout }) => {
                return self.register_physical(PlayerId::new(*player), layout);
            }
            (Role::Host, Command::ReleasePaperCard { card }) => {
                let card = CardId::new(*card);
                if !self.session.is_on_paper(card)? {
                    return Err(AppError::Forbidden);
                }
                let CardState::Held(holder) = self.session.card_state(card)? else {
                    return Err(SessionError::CardNotOwned(card).into());
                };
                self.session.release(holder, card)?.events
            }
            (Role::Host, Command::AddPlayer { nickname }) => self.session.join(nickname)?.events,
            (_, Command::RenamePlayer { player, nickname }) => {
                let player = target(role, *player)?;
                self.session.rename(player, nickname)?.events
            }
            (_, Command::SetCardStyle { player, style }) => {
                let player = target(role, *player)?;
                self.session
                    .set_card_style(player, domain_card_style(*style))?
                    .events
            }
            (_, Command::SetResting { player, resting }) => {
                let player = target(role, *player)?;
                self.session.set_resting(player, *resting)?.events
            }
            (_, Command::RemovePlayer { player }) => {
                let player = target(role, *player)?;
                let nickname = self
                    .session
                    .player(player)
                    .map(|known| known.name.as_str().to_owned());
                let events = self.session.leave(player)?.events;
                let mut effect = self.effect_of(&events);
                effect.revoked = self.revoke_player(player);
                if let (Role::Host, Some(nickname)) = (role, nickname) {
                    effect
                        .notices
                        .push(Notice::all(Event::PlayerExpelled { nickname }));
                }
                return Ok(effect);
            }
            (Role::Host, Command::ReleaseRestingCards { player }) => {
                self.session
                    .release_resting_cards(PlayerId::new(*player))?
                    .events
            }
            (Role::Host, Command::SetPaid { player, paid }) => {
                self.session.set_paid(PlayerId::new(*player), *paid)?.events
            }
            (Role::Host, Command::CorrectWinners { line, bingo }) => {
                let line: Vec<CardId> = line.iter().map(|card| CardId::new(*card)).collect();
                let bingo: Vec<CardId> = bingo.iter().map(|card| CardId::new(*card)).collect();
                self.session.correct_winners(&line, &bingo)?.events
            }
            (Role::Host, Command::StartDrawing) => self.session.start_drawing()?.events,
            (Role::Host, Command::DrawBall) => self.session.draw(random)?.events,
            (Role::Host, Command::SetAutoDraw { interval_seconds }) => {
                if !matches!(
                    self.session.game_phase(),
                    GamePhase::Drawing | GamePhase::Paused
                ) {
                    return Err(SessionError::InvalidSessionState.into());
                }
                self.auto_draw.set(*interval_seconds)?;
                if !self.auto_draw.is_on() && self.session.game_phase() == GamePhase::Paused {
                    self.session.resume()?.events
                } else {
                    Vec::new()
                }
            }
            (Role::Host, Command::SetPlayerStage { visible }) => {
                return self.set_player_stage(*visible);
            }
            (Role::Host, Command::Pause) => {
                if !self.auto_draw.is_on() {
                    return Err(SessionError::InvalidSessionState.into());
                }
                self.session.pause()?.events
            }
            (Role::Host, Command::Resume) => self.session.resume()?.events,
            (Role::Host, Command::Claim { card, figure }) => {
                self.session
                    .claim_as_host(CardId::new(*card), domain_figure(*figure))?
                    .events
            }
            (Role::Host, Command::RejectClaim { claim }) => {
                self.session.reject_claim(ClaimId::new(*claim))?.events
            }
            (Role::Host, Command::Resolve { figure, claims }) => {
                let claims: Vec<ClaimId> = claims.iter().map(|id| ClaimId::new(*id)).collect();
                self.session
                    .resolve(domain_figure(*figure), &claims)?
                    .events
            }
            (Role::Host, Command::OpenNextGame) => self.session.open_next_game()?.events,
            (Role::Host, Command::AbortGame) => self.session.abort_game()?.events,
            (Role::Host, Command::CloseSession) => self.session.close()?.events,
            (Role::Host, Command::CloseSessionWithGala) => {
                self.session.close_with_gala(random)?.events
            }
            (Role::Player(player), Command::ReserveCard { card }) => {
                self.session.reserve(player, CardId::new(*card))?.events
            }
            (_, Command::QuickPick { player, count }) => {
                let player = match (role, player) {
                    (Role::Player(me), None) => me,
                    (_, Some(player)) => target(role, *player)?,
                    (_, None) => return Err(AppError::Forbidden),
                };
                self.session
                    .quick_pick(player, *count as usize, random)?
                    .events
            }
            (Role::Host, Command::ReleaseCard { card }) => {
                let card = CardId::new(*card);
                let CardState::Held(holder) = self.session.card_state(card)? else {
                    return Err(SessionError::CardNotOwned(card).into());
                };
                self.session.release(holder, card)?.events
            }
            (Role::Player(player), Command::ReleaseCard { card }) => {
                self.session.release_own(player, CardId::new(*card))?.events
            }
            (Role::Player(player), Command::Mark { card, number }) => {
                self.session
                    .mark(player, CardId::new(*card), ball(*number)?)?
                    .events
            }
            (Role::Player(player), Command::Unmark { card, number }) => {
                self.session
                    .unmark(player, CardId::new(*card), ball(*number)?)?
                    .events
            }
            (Role::Player(player), Command::Claim { card, figure }) => {
                self.session
                    .claim(player, CardId::new(*card), domain_figure(*figure))?
                    .events
            }
            _ => return Err(AppError::Forbidden),
        };
        let mut effect = self.effect_of(&events);
        if role == Role::Host {
            effect.notices.extend(self.host_change_notices(&events));
        }
        Ok(effect)
    }

    fn claim_pauses_auto_draw(&self) -> bool {
        self.auto_draw.is_on() && self.session.game_phase() == GamePhase::Drawing
    }

    fn register_physical(&mut self, player: PlayerId, layout: &Layout) -> Result<Effect, AppError> {
        let layout = card_layout(layout)?;
        let available_before: BTreeSet<CardId> =
            self.session.available_cards().into_iter().collect();
        let events = self.session.register_physical(player, layout)?.events;
        let available_after: BTreeSet<CardId> =
            self.session.available_cards().into_iter().collect();
        let mut effect = self.effect_of(&events);
        effect.notices.extend(self.host_change_notices(&events));
        let withdrawn: Vec<u32> = available_before
            .difference(&available_after)
            .map(|card| card.value())
            .collect();
        if !withdrawn.is_empty() {
            effect
                .notices
                .push(Notice::all(Event::CardsUnavailable { cards: withdrawn }));
        }
        Ok(effect)
    }

    fn effect_of(&self, events: &[SessionEvent]) -> Effect {
        Effect {
            notices: self.notices_for(events),
            resync: events.iter().any(|event| {
                matches!(
                    event,
                    SessionEvent::NextGameOpened { .. }
                        | SessionEvent::GameAborted { .. }
                        | SessionEvent::GameCorrected { .. }
                        | SessionEvent::PlayerLeft { .. }
                )
            }),
            revoked: Vec::new(),
        }
    }

    fn set_player_stage(&mut self, visible: bool) -> Result<Effect, AppError> {
        if self.session.is_closed() {
            return Err(SessionError::SessionClosed.into());
        }
        let changed = self.player_stage_visible != visible;
        self.player_stage_visible = visible;
        Ok(Effect {
            notices: changed
                .then(|| Notice::all(Event::PlayerStageChanged { visible }))
                .into_iter()
                .collect(),
            ..Effect::default()
        })
    }

    fn refresh_auto_draw(&mut self, before: AutoDraw, effect: &mut Effect, now: Timestamp) {
        let ball_drawn = effect
            .notices
            .iter()
            .any(|notice| matches!(notice.event, Event::BallDrawn { .. }));
        self.auto_draw.refresh(
            self.session.game_phase(),
            self.session.drum().is_empty(),
            self.session.has_pending_claims(),
            ball_drawn,
            now,
        );
        if self.auto_draw.view() != before.view() {
            effect.notices.push(Notice::all(Event::AutoDrawChanged {
                auto_draw: self.auto_draw.view(),
            }));
        }
    }

    fn revoke_player(&mut self, player: PlayerId) -> Vec<TokenHash> {
        self.link_codes.remove(&player);
        let revoked: Vec<TokenHash> = self
            .devices
            .iter()
            .filter(|(_, role)| **role == Role::Player(player))
            .map(|(token, _)| token.clone())
            .collect();
        for token in &revoked {
            self.devices.remove(token);
            self.connections.remove(token);
        }
        revoked
    }

    pub(crate) fn is_linked(&self, player: PlayerId) -> bool {
        self.devices
            .values()
            .any(|role| *role == Role::Player(player))
    }

    pub(crate) fn link_code_views(&self) -> Vec<LinkCodeView> {
        let mut views: Vec<LinkCodeView> = self
            .link_codes
            .iter()
            .map(|(player, code)| LinkCodeView {
                player: player.value(),
                code: code.as_str().to_owned(),
            })
            .collect();
        views.sort_by_key(|view| view.player);
        views
    }

    fn role_connected(&self, role: Role) -> bool {
        self.connections
            .keys()
            .any(|token| self.devices.get(token) == Some(&role))
    }

    fn connection_notice(&self, role: Role, was_connected: bool) -> Vec<Notice> {
        let Role::Player(player) = role else {
            return Vec::new();
        };
        let connected = self.role_connected(role);
        if connected == was_connected {
            return Vec::new();
        }
        vec![Notice::all(Event::PlayerConnection {
            player: player.value(),
            connected,
        })]
    }
}

impl<T> Applied<T> {
    pub fn with_value<U>(self, value: U) -> Applied<U> {
        Applied {
            value,
            notices: self.notices,
            record: self.record,
            resync: self.resync,
            revoked: self.revoked,
        }
    }
}

fn ball(number: u8) -> Result<BallNumber, AppError> {
    BallNumber::new(number).map_err(|error| SessionError::from(error).into())
}

fn card_layout(layout: &Layout) -> Result<CardLayout, AppError> {
    if layout.len() != ROWS || layout.iter().any(|row| row.len() != COLUMNS) {
        return Err(AppError::InvalidLayout);
    }
    let mut card = [[None; COLUMNS]; ROWS];
    for (row, cells) in layout.iter().enumerate() {
        card[row].copy_from_slice(cells);
    }
    Ok(card)
}

fn ensure_version(record: &JournalRecord) -> Result<(), AppError> {
    if record.version == JOURNAL_VERSION {
        Ok(())
    } else {
        Err(AppError::Replay(format!(
            "unsupported journal version {}",
            record.version
        )))
    }
}

fn ensure_consumed(random: ReplayRandom, index: usize) -> Result<(), AppError> {
    if random.finished_cleanly() {
        Ok(())
    } else {
        Err(AppError::Replay(format!(
            "record {index} did not reproduce its randomness"
        )))
    }
}

fn target(role: Role, player: u32) -> Result<PlayerId, AppError> {
    let player = PlayerId::new(player);
    match role {
        Role::Host => Ok(player),
        Role::Player(me) if me == player => Ok(player),
        _ => Err(AppError::Forbidden),
    }
}
