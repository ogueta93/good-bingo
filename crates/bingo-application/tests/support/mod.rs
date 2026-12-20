#![allow(dead_code)]

use std::collections::BTreeMap;

use bingo_application::{
    AppError, Applied, CodeGenerator, DeviceToken, GameCode, HostCode, JoinOutcome, JournalRecord,
    LinkCode, Notice, Role, SessionService, Timestamp, TokenHash,
};
use bingo_domain::{
    BallNumber, CardId, Figure as DomainFigure, GamePhase, PlayerId, PlayerStatus, RandomSource,
};
use bingo_protocol::{
    Command, CreateSessionRequest, Currency, Event, Figure, JoinRequest, JoinRole, SessionView,
};

pub struct SeededRandom(u64);

impl SeededRandom {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl RandomSource for SeededRandom {
    fn next_below(&mut self, upper: usize) -> usize {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z % upper as u64) as usize
    }
}

impl CodeGenerator for SeededRandom {
    fn game_code(&mut self) -> GameCode {
        GameCode::random(self)
    }

    fn host_code(&mut self) -> HostCode {
        HostCode::random(self)
    }

    fn link_code(&mut self) -> LinkCode {
        LinkCode::random(self)
    }
}

pub const MAX_DEVICES: usize = 50;

const PHYSICAL_LAYOUT: [[Option<u8>; 9]; 3] = [
    [
        Some(1),
        None,
        Some(21),
        None,
        Some(41),
        None,
        Some(61),
        None,
        Some(81),
    ],
    [
        Some(5),
        Some(12),
        None,
        Some(32),
        None,
        Some(52),
        None,
        Some(72),
        None,
    ],
    [
        None,
        Some(15),
        None,
        Some(35),
        None,
        Some(55),
        None,
        Some(75),
        Some(90),
    ],
];

pub fn physical_layout() -> Vec<Vec<Option<u8>>> {
    PHYSICAL_LAYOUT.iter().map(|row| row.to_vec()).collect()
}

pub fn request() -> CreateSessionRequest {
    CreateSessionRequest {
        price_cents: 100,
        line_percentage: 30,
        bingo_percentage: 70,
        series: 2,
        currency: Currency::Eur,
        rounding: false,
    }
}

pub struct Table {
    pub service: SessionService,
    pub host: TokenHash,
    pub host_code: HostCode,
    pub random: SeededRandom,
    pub now: Timestamp,
    pub records: Vec<JournalRecord>,
    pub players: BTreeMap<PlayerId, TokenHash>,
}

impl Table {
    pub fn new() -> Self {
        Self::seeded(7)
    }

    pub fn seeded(seed: u64) -> Self {
        Self::with_request(&request(), seed)
    }

    pub fn with_request(request: &CreateSessionRequest, seed: u64) -> Self {
        let mut random = SeededRandom::new(seed);
        let game_code = random.game_code();
        let host_code = random.host_code();
        let host_token = DeviceToken::random(&mut random);
        let now = Timestamp::from_millis(1_000_000);
        let (service, record) = SessionService::create(
            request,
            game_code,
            host_code.clone(),
            &host_token,
            &mut random,
            now,
        )
        .unwrap();
        Self {
            service,
            host: host_token.hash(),
            host_code,
            random,
            now,
            records: vec![record],
            players: BTreeMap::new(),
        }
    }

    pub fn join(
        &mut self,
        role: JoinRole,
        nickname: Option<&str>,
        host_code: Option<&str>,
    ) -> Result<(TokenHash, Applied<JoinOutcome>), AppError> {
        self.join_with(request_for(role, nickname, host_code, None))
    }

    pub fn link(&mut self, code: &str) -> Result<(TokenHash, Applied<JoinOutcome>), AppError> {
        self.join_with(request_for(JoinRole::Player, None, None, Some(code)))
    }

    pub fn join_with(
        &mut self,
        request: JoinRequest,
    ) -> Result<(TokenHash, Applied<JoinOutcome>), AppError> {
        let token = DeviceToken::random(&mut self.random);
        let applied = self.service.join(&request, &token, MAX_DEVICES, self.now)?;
        self.records.push(applied.record.clone());
        Ok((token.hash(), applied))
    }

    pub fn player(&mut self, nickname: &str) -> (TokenHash, PlayerId) {
        let (token, applied) = self.join(JoinRole::Player, Some(nickname), None).unwrap();
        let player = applied.value.player.unwrap();
        self.players.insert(player, token.clone());
        (token, player)
    }

    pub fn display(&mut self) -> TokenHash {
        self.join(JoinRole::Display, None, None).unwrap().0
    }

    pub fn second_host(&mut self) -> TokenHash {
        let host_code = self.host_code.as_str().to_owned();
        self.join(JoinRole::Host, None, Some(&host_code)).unwrap().0
    }

    pub fn run(&mut self, token: &TokenHash, command: Command) -> Result<Applied<()>, AppError> {
        let mut codes = SeededRandom::new(self.now.millis());
        let applied =
            self.service
                .execute(token, command, &mut self.random, &mut codes, self.now)?;
        self.records.push(applied.record.clone());
        Ok(applied)
    }

    pub fn host(&mut self, command: Command) -> Applied<()> {
        let host = self.host.clone();
        self.run(&host, command).unwrap()
    }

    pub fn tick(&mut self) -> Option<Applied<()>> {
        let applied = self
            .service
            .auto_draw_tick(&mut self.random, self.now)
            .unwrap()?;
        self.records.push(applied.record.clone());
        Some(applied)
    }

    pub fn advance(&mut self, seconds: u32) {
        self.now = self.now.plus_seconds(seconds);
    }

    pub fn advance_millis(&mut self, millis: u64) {
        self.now = self.now.plus_millis(millis);
    }

    pub fn view(&self, token: &TokenHash) -> SessionView {
        self.service.view_for(token).unwrap()
    }

    pub fn quick_pick(&mut self, player: PlayerId, count: u32) {
        let token = self.players[&player].clone();
        self.run(
            &token,
            Command::QuickPick {
                player: None,
                count,
            },
        )
        .unwrap();
    }

    pub fn pay_everyone(&mut self) {
        let session = self.service.session();
        let payers: Vec<PlayerId> = session
            .players()
            .filter(|player| player.status == PlayerStatus::Active)
            .map(|player| player.id)
            .filter(|&player| !session.cards_of(player).is_empty() && !session.has_paid(player))
            .collect();
        for player in payers {
            self.host(Command::SetPaid {
                player: player.value(),
                paid: true,
            });
        }
    }

    pub fn start_drawing(&mut self) -> Applied<()> {
        self.pay_everyone();
        self.host(Command::StartDrawing)
    }

    pub fn drawn(&self) -> usize {
        self.service.session().drum().position().value() as usize
    }

    pub fn draw_until(&mut self, figure: DomainFigure) -> CardId {
        loop {
            if let Some(card) = self.first_card_with(figure) {
                return card;
            }
            self.host(Command::DrawBall);
        }
    }

    pub fn first_card_with(&self, figure: DomainFigure) -> Option<CardId> {
        let session = self.service.session();
        session.game_cards().map(|played| played.id).find(|card| {
            let progress = session.card_progress(*card).unwrap();
            match figure {
                DomainFigure::Line => progress.line == 100,
                DomainFigure::Bingo => progress.bingo == 100,
            }
        })
    }

    pub fn holder_token(&self, card: CardId) -> TokenHash {
        let holder = self
            .service
            .session()
            .game_cards()
            .find(|played| played.id == card)
            .unwrap()
            .holder;
        self.players[&holder].clone()
    }

    pub fn mark_drawn(&mut self, card: CardId) {
        let token = self.holder_token(card);
        let session = self.service.session();
        let numbers: Vec<BallNumber> = session
            .card(card)
            .unwrap()
            .numbers()
            .intersection(session.drum().drawn())
            .iter()
            .collect();
        for number in numbers {
            self.run(
                &token,
                Command::Mark {
                    card: card.value(),
                    number: number.value(),
                },
            )
            .unwrap();
        }
    }

    pub fn claim(&mut self, card: CardId, figure: Figure) -> u32 {
        let token = self.holder_token(card);
        let applied = self
            .run(
                &token,
                Command::Claim {
                    card: card.value(),
                    figure,
                },
            )
            .unwrap();
        events(&applied)
            .into_iter()
            .find_map(|event| match event {
                Event::ClaimSubmitted { claim } => Some(claim.id),
                _ => None,
            })
            .unwrap()
    }

    pub fn win(&mut self, figure: Figure) -> CardId {
        if figure == Figure::Bingo && self.service.session().is_figure_open(DomainFigure::Line) {
            self.win(Figure::Line);
        }
        let domain = match figure {
            Figure::Line => DomainFigure::Line,
            Figure::Bingo => DomainFigure::Bingo,
        };
        let card = self.draw_until(domain);
        self.mark_drawn(card);
        let claim = self.claim(card, figure);
        self.host(Command::Resolve {
            figure,
            claims: vec![claim],
        });
        if figure == Figure::Line && self.service.session().game_phase() == GamePhase::Paused {
            self.host(Command::Resume);
        }
        card
    }

    pub fn tokens(&self) -> Vec<TokenHash> {
        self.service.device_tokens().cloned().collect()
    }
}

pub fn events<T>(applied: &Applied<T>) -> Vec<Event> {
    applied
        .notices
        .iter()
        .map(|notice| notice.event.clone())
        .collect()
}

pub fn seen_by<T>(applied: &Applied<T>, role: Role) -> Vec<Event> {
    applied
        .notices
        .iter()
        .filter(|notice: &&Notice| notice.audience.includes(role))
        .map(|notice| notice.event.clone())
        .collect()
}

pub fn request_for(
    role: JoinRole,
    nickname: Option<&str>,
    host_code: Option<&str>,
    link_code: Option<&str>,
) -> JoinRequest {
    JoinRequest {
        code: String::new(),
        role,
        nickname: nickname.map(str::to_owned),
        host_code: host_code.map(str::to_owned),
        link_code: link_code.map(str::to_owned),
    }
}
