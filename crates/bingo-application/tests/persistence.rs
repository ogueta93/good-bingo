mod support;

use std::collections::BTreeSet;

use bingo_application::{
    AppError, ExpiryPolicy, JournalRecord, RecordedCommand, RecordedRole, SessionService, TokenHash,
};
use bingo_domain::RandomSource;
use bingo_protocol::{AutoDrawView, Command, Currency, Figure, JoinRole, SessionView};
use support::*;

const HOUR: u64 = 60 * 60 * 1_000;
const POLICY: ExpiryPolicy = ExpiryPolicy {
    inactive_millis: 6 * HOUR,
    unused_millis: 2 * HOUR,
    closed_retention_millis: 24 * HOUR,
};

fn without_auto_draw(mut view: SessionView) -> SessionView {
    view.public.auto_draw = AutoDrawView {
        interval_seconds: None,
        next_draw_at: None,
    };
    view
}

fn assert_replay_matches(table: &Table) {
    let replayed = SessionService::replay(&table.records).expect("replay");
    assert_eq!(replayed.journal_length(), table.records.len() as u64);
    assert_eq!(replayed.journal_length(), table.service.journal_length());
    let mut original_tokens = table.tokens();
    let mut replayed_tokens: Vec<TokenHash> = replayed.device_tokens().cloned().collect();
    original_tokens.sort();
    replayed_tokens.sort();
    assert_eq!(replayed_tokens, original_tokens);
    for token in &original_tokens {
        assert_eq!(
            without_auto_draw(replayed.view_for(token).unwrap()),
            without_auto_draw(table.view(token)),
        );
    }
    assert_eq!(replayed.session().drum(), table.service.session().drum());
    assert_eq!(
        replayed.session().claims(),
        table.service.session().claims()
    );
}

struct Chaos {
    random: SeededRandom,
}

impl Chaos {
    fn pick<T: Clone>(&mut self, items: &[T]) -> Option<T> {
        (!items.is_empty()).then(|| items[self.random.next_below(items.len())].clone())
    }

    fn below(&mut self, upper: usize) -> usize {
        self.random.next_below(upper)
    }

    fn step(&mut self, table: &mut Table) {
        let players: Vec<TokenHash> = table
            .players
            .values()
            .filter(|token| table.service.view_for(token).is_ok())
            .cloned()
            .collect();
        match self.below(24) {
            0 => {
                table.advance(self.below(15) as u32);
                let _ = table
                    .service
                    .auto_draw_tick(&mut table.random, table.now)
                    .map(|applied| {
                        if let Some(applied) = applied {
                            table.records.push(applied.record);
                        }
                    });
            }
            1..=3 => self.host(table, Command::DrawBall),
            4 => {
                let players: Vec<u32> = table
                    .view(&table.host)
                    .public
                    .players
                    .iter()
                    .map(|player| player.id)
                    .collect();
                for player in players {
                    let paid = self.below(4) != 0;
                    self.host(table, Command::SetPaid { player, paid });
                }
                self.host(table, Command::StartDrawing);
            }
            5 => {
                let command = [
                    Command::Pause,
                    Command::Resume,
                    Command::AbortGame,
                    Command::OpenNextGame,
                ];
                let command = self.pick(&command).unwrap();
                self.host(table, command);
            }
            6 => {
                let interval = [None, Some(3), Some(10), Some(2)];
                let interval_seconds = self.pick(&interval).unwrap();
                self.host(table, Command::SetAutoDraw { interval_seconds });
            }
            7 => {
                let claims: Vec<u32> = table
                    .view(&table.host)
                    .public
                    .game
                    .claims
                    .iter()
                    .filter(|claim| claim.status == bingo_protocol::ClaimStatus::Pending)
                    .map(|claim| claim.id)
                    .collect();
                let figure = self.pick(&[Figure::Line, Figure::Bingo]).unwrap();
                let chosen: Vec<u32> = claims.into_iter().filter(|_| self.below(2) == 0).collect();
                self.host(
                    table,
                    Command::Resolve {
                        figure,
                        claims: chosen,
                    },
                );
            }
            8 => {
                let command = [
                    Command::AddSeries { count: 1 },
                    Command::ChangeConfiguration {
                        price_cents: 50 + self.below(200) as u32,
                        line_percentage: 20,
                        bingo_percentage: 60,
                        currency: Currency::Gbp,
                        rounding: self.below(2) == 0,
                    },
                    Command::SetExtraPot {
                        amount_cents: self.below(300) as u32,
                    },
                    Command::RegenerateHostCode,
                    Command::SetPlayerStage {
                        visible: self.below(2) == 0,
                    },
                ];
                let command = self.pick(&command).unwrap();
                self.host(table, command);
            }
            9 => {
                let card = self.below(40) as u32 + 1;
                let command = match self.below(3) {
                    0 => Command::RegisterPhysicalCard {
                        player: self.below(4) as u32 + 1,
                        layout: physical_layout(),
                    },
                    1 => Command::ReleasePaperCard { card },
                    _ => Command::Claim {
                        card,
                        figure: self.pick(&[Figure::Line, Figure::Bingo]).unwrap(),
                    },
                };
                self.host(table, command);
            }
            10..=11 => {
                let Some(token) = self.pick(&players) else {
                    return;
                };
                let command = match self.below(3) {
                    0 => Command::ReserveCard {
                        card: self.below(40) as u32 + 1,
                    },
                    1 => Command::QuickPick {
                        player: None,
                        count: self.below(3) as u32 + 1,
                    },
                    _ => Command::ReleaseCard {
                        card: self.below(40) as u32 + 1,
                    },
                };
                let _ = table.run(&token, command);
            }
            12..=17 => {
                let Some(token) = self.pick(&players) else {
                    return;
                };
                let view = table.view(&token);
                let Some(card) = self.pick(&view.own_cards) else {
                    return;
                };
                let Some(number) = self.pick(&view.public.game.drawn) else {
                    return;
                };
                let command = if self.below(5) == 0 {
                    Command::Unmark {
                        card: card.id,
                        number,
                    }
                } else {
                    Command::Mark {
                        card: card.id,
                        number,
                    }
                };
                let _ = table.run(&token, command);
            }
            18 => {
                let Some(token) = self.pick(&players) else {
                    return;
                };
                let view = table.view(&token);
                let Some(card) = self.pick(&view.own_cards) else {
                    return;
                };
                let figure = self.pick(&[Figure::Line, Figure::Bingo]).unwrap();
                let _ = table.run(
                    &token,
                    Command::Claim {
                        card: card.id,
                        figure,
                    },
                );
            }
            19 => {
                let pending: Vec<u32> = table
                    .view(&table.host)
                    .public
                    .game
                    .claims
                    .iter()
                    .filter(|claim| claim.status == bingo_protocol::ClaimStatus::Pending)
                    .map(|claim| claim.id)
                    .collect();
                if let Some(claim) = self.pick(&pending) {
                    self.host(table, Command::RejectClaim { claim });
                }
            }
            20 => {
                let player = self.below(6) as u32 + 1;
                let command = match self.below(7) {
                    0 => Command::AddPlayer {
                        nickname: format!("Paper {}", self.below(8)),
                    },
                    1 => Command::RenamePlayer {
                        player,
                        nickname: format!("Renamed {}", self.below(8)),
                    },
                    2 => Command::SetResting {
                        player,
                        resting: self.below(2) == 0,
                    },
                    3 => Command::RemovePlayer { player },
                    4 => {
                        let resting: Vec<u32> = table
                            .view(&table.host)
                            .public
                            .players
                            .iter()
                            .filter(|player| player.resting)
                            .map(|player| player.id)
                            .collect();
                        let Some(player) = self.pick(&resting) else {
                            return;
                        };
                        Command::ReleaseRestingCards { player }
                    }
                    5 => Command::GenerateLinkCode { player },
                    _ => {
                        let complete = |figure| {
                            table
                                .first_card_with(figure)
                                .map(|card| card.value())
                                .into_iter()
                                .collect::<Vec<u32>>()
                        };
                        Command::CorrectWinners {
                            line: complete(bingo_domain::Figure::Line),
                            bingo: complete(bingo_domain::Figure::Bingo),
                        }
                    }
                };
                self.host(table, command);
            }
            21 => {
                let Some(token) = self.pick(&players) else {
                    return;
                };
                let Some(player) = table.view(&token).me else {
                    return;
                };
                let command = match self.below(3) {
                    0 => Command::RenamePlayer {
                        player,
                        nickname: format!("Self {}", self.below(8)),
                    },
                    1 => Command::SetResting {
                        player,
                        resting: self.below(2) == 0,
                    },
                    _ => Command::RemovePlayer { player },
                };
                let _ = table.run(&token, command);
            }
            22 => {
                let Some(host) = table.view(&table.host).host else {
                    return;
                };
                let codes: Vec<String> =
                    host.link_codes.into_iter().map(|link| link.code).collect();
                let Some(code) = self.pick(&codes) else {
                    return;
                };
                if let Ok((token, applied)) = table.link(&code) {
                    table.players.insert(applied.value.player.unwrap(), token);
                }
            }
            _ => {
                let nickname = format!("Player {}", self.below(8));
                if let Ok((token, applied)) = table.join(JoinRole::Player, Some(&nickname), None) {
                    table.players.insert(applied.value.player.unwrap(), token);
                }
            }
        }
    }

    fn host(&mut self, table: &mut Table, command: Command) {
        let host = table.host.clone();
        let _ = table.run(&host, command);
    }
}

#[test]
fn replay_reproduces_the_exact_state_after_random_command_sequences() {
    let mut management = BTreeSet::new();
    for seed in 0..24 {
        let mut table = Table::seeded(seed);
        table.player("Diego");
        table.player("Alejandro");
        table.display();
        table.second_host();
        let mut chaos = Chaos {
            random: SeededRandom::new(seed * 31 + 5),
        };
        for step in 0..400 {
            chaos.step(&mut table);
            if step % 100 == 99 {
                assert_replay_matches(&table);
            }
        }
        assert!(table.records.len() > 50, "seed {seed} barely moved");
        management.extend(table.records.iter().filter_map(management_kind));
    }
    assert_eq!(
        management.into_iter().collect::<Vec<_>>(),
        vec![
            "add",
            "leave",
            "link",
            "link code",
            "release resting",
            "rename",
            "rest"
        ]
    );
}

fn management_kind(record: &JournalRecord) -> Option<&'static str> {
    match &record.command {
        RecordedCommand::GenerateLinkCode { .. } => Some("link code"),
        RecordedCommand::Join {
            role: RecordedRole::Linked { .. },
            ..
        } => Some("link"),
        RecordedCommand::Device { command, .. } => match command {
            Command::AddPlayer { .. } => Some("add"),
            Command::RenamePlayer { .. } => Some("rename"),
            Command::SetResting { .. } => Some("rest"),
            Command::RemovePlayer { .. } => Some("leave"),
            Command::ReleaseRestingCards { .. } => Some("release resting"),
            Command::CorrectWinners { .. } => Some("correct"),
            _ => None,
        },
        _ => None,
    }
}

#[test]
fn replay_reproduces_paper_cards_corrections_links_and_departures() {
    let mut table = Table::seeded(13);
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 3);
    table.host(Command::AddPlayer {
        nickname: "Carmen".into(),
    });
    let carmen = table
        .view(&table.host.clone())
        .public
        .players
        .iter()
        .find(|player| player.nickname == "Carmen")
        .unwrap()
        .id;
    table.host(Command::RegisterPhysicalCard {
        player: carmen,
        layout: physical_layout(),
    });
    table.start_drawing();
    table.host(Command::DrawBall);
    let winner = table.win(Figure::Bingo);
    table.host(Command::CorrectWinners {
        line: vec![],
        bingo: vec![winner.value()],
    });
    table.host(Command::GenerateLinkCode { player: carmen });
    let code = table.view(&table.host.clone()).host.unwrap().link_codes[0]
        .code
        .clone();
    table.link(&code).unwrap();
    table.host(Command::OpenNextGame);
    table.host(Command::RemovePlayer {
        player: diego.value(),
    });
    assert_replay_matches(&table);
}

#[test]
fn replay_reproduces_complete_games() {
    let mut table = Table::seeded(11);
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 4);
    table.quick_pick(alejandro, 3);
    for _ in 0..2 {
        table.start_drawing();
        table.win(Figure::Line);
        table.win(Figure::Bingo);
        table.host(Command::OpenNextGame);
    }
    table.host(Command::CloseSession);
    assert_replay_matches(&table);
}

#[test]
fn replay_reproduces_aborted_games() {
    let mut table = Table::seeded(13);
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 2);
    table.quick_pick(alejandro, 1);
    table.host(Command::SetExtraPot { amount_cents: 150 });
    table.start_drawing();
    table.win(Figure::Line);
    table.host(Command::AbortGame);
    assert_replay_matches(&table);
    table.start_drawing();
    table.win(Figure::Bingo);
    assert_replay_matches(&table);
}

#[test]
fn replay_reproduces_rounded_prizes_and_the_extra_pot() {
    let mut table = Table::seeded(12);
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.host(Command::ChangeConfiguration {
        price_cents: 37,
        line_percentage: 20,
        bingo_percentage: 70,
        currency: Currency::Usd,
        rounding: true,
    });
    table.quick_pick(diego, 3);
    table.quick_pick(alejandro, 1);
    table.host(Command::SetExtraPot { amount_cents: 13 });
    table.start_drawing();
    table.win(Figure::Bingo);
    table.host(Command::OpenNextGame);
    assert_replay_matches(&table);
    let replayed = SessionService::replay(&table.records).unwrap();
    assert_eq!(
        replayed.session().extra_pot(),
        table.service.session().extra_pot()
    );
    assert!(replayed.session().config().rounding());
}

#[test]
fn replay_resets_auto_draw() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    table.start_drawing();
    table.host(Command::SetAutoDraw {
        interval_seconds: Some(5),
    });
    let replayed = SessionService::replay(&table.records).unwrap();
    assert_eq!(replayed.next_auto_draw_at(), None);
}

#[test]
fn an_empty_journal_cannot_be_replayed() {
    assert!(matches!(
        SessionService::replay(&[]),
        Err(AppError::Replay(_))
    ));
}

#[test]
fn a_journal_must_start_with_the_creation() {
    let mut table = Table::new();
    table.player("Diego");
    let records: Vec<JournalRecord> = table.records[1..].to_vec();
    assert!(matches!(
        SessionService::replay(&records),
        Err(AppError::Replay(_))
    ));
}

#[test]
fn unknown_journal_versions_are_rejected() {
    let mut table = Table::new();
    table.player("Diego");
    table.records[1].version = 99;
    assert!(matches!(
        SessionService::replay(&table.records),
        Err(AppError::Replay(_))
    ));
}

#[test]
fn tampered_randomness_is_detected() {
    let mut table = Table::new();
    let mut extra = table.records.clone();
    extra[0].random.push(0);
    assert!(matches!(
        SessionService::replay(&extra),
        Err(AppError::Replay(_))
    ));

    let mut missing = table.records.clone();
    missing[0].random.pop();
    assert!(matches!(
        SessionService::replay(&missing),
        Err(AppError::Replay(_))
    ));

    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    table.start_drawing();
    table.host(Command::DrawBall);
    let last = table.records.len() - 1;
    table.records[last].random = vec![500];
    assert!(matches!(
        SessionService::replay(&table.records),
        Err(AppError::Replay(_))
    ));
}

#[test]
fn records_that_no_longer_apply_are_rejected() {
    let mut table = Table::new();
    table.player("Diego");
    let mut records = table.records.clone();
    records.push(JournalRecord {
        command: RecordedCommand::Device {
            token: table.host.clone(),
            command: Command::DrawBall,
        },
        ..records[1].clone()
    });
    assert!(matches!(
        SessionService::replay(&records),
        Err(AppError::Replay(_))
    ));
}

#[test]
fn an_inactive_session_without_devices_expires() {
    let mut table = Table::new();
    table.player("Diego");
    let last_activity = table.now;
    assert!(
        !table
            .service
            .is_expired(last_activity.plus_seconds(6 * 3600 - 1), POLICY)
    );
    assert!(
        table
            .service
            .is_expired(last_activity.plus_seconds(6 * 3600), POLICY)
    );
}

#[test]
fn a_session_no_player_joined_expires_sooner() {
    let mut table = Table::new();
    let created = table.now;
    let expired_after = |table: &Table, seconds| {
        table
            .service
            .is_expired(created.plus_seconds(seconds), POLICY)
    };
    assert!(!expired_after(&table, 2 * 3600 - 1));
    assert!(expired_after(&table, 2 * 3600));

    let (token, diego) = table.player("Diego");
    table
        .run(
            &token,
            Command::RemovePlayer {
                player: diego.value(),
            },
        )
        .unwrap();
    assert!(!expired_after(&table, 2 * 3600));
}

#[test]
fn a_connected_session_does_not_expire_for_inactivity() {
    let mut table = Table::new();
    let host = table.host.clone();
    table.service.connect(&host, table.now).unwrap();
    assert!(
        !table
            .service
            .is_expired(table.now.plus_seconds(48 * 3600), POLICY)
    );
}

#[test]
fn activity_postpones_expiry() {
    let mut table = Table::new();
    table.advance(5 * 3600);
    table.player("Diego");
    assert!(
        !table
            .service
            .is_expired(table.now.plus_seconds(3600), POLICY)
    );
}

#[test]
fn a_closed_session_is_kept_for_the_retention_time() {
    let mut table = Table::new();
    let host = table.host.clone();
    table.service.connect(&host, table.now).unwrap();
    table.host(Command::CloseSession);
    let closed_at = table.now;
    assert!(
        !table
            .service
            .is_expired(closed_at.plus_seconds(24 * 3600 - 1), POLICY)
    );
    assert!(table.view(&host).public.closed);
    assert!(
        table
            .service
            .is_expired(closed_at.plus_seconds(24 * 3600), POLICY)
    );
}

#[test]
fn the_closing_time_survives_a_replay() {
    let mut table = Table::new();
    table.host(Command::CloseSession);
    let replayed = SessionService::replay(&table.records).unwrap();
    assert!(replayed.is_expired(table.now.plus_seconds(24 * 3600), POLICY));
    assert!(!replayed.is_expired(table.now.plus_seconds(3600), POLICY));
}

fn auto_draw_claim_table() -> Table {
    let mut table = Table::seeded(17);
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 3);
    table.start_drawing();
    table.host(Command::SetAutoDraw {
        interval_seconds: Some(5),
    });
    let card = table.draw_until(bingo_domain::Figure::Line);
    table.mark_drawn(card);
    table.claim(card, Figure::Line);
    table
}

#[test]
fn replay_reproduces_a_claim_that_paused_auto_draw() {
    let table = auto_draw_claim_table();
    assert!(matches!(
        table.records.last().unwrap().command,
        RecordedCommand::ClaimPausingAutoDraw { .. }
    ));
    assert_replay_matches(&table);
}

#[test]
fn journals_from_before_claims_paused_auto_draw_replay_as_before() {
    let mut table = auto_draw_claim_table();
    let last = table.records.last_mut().unwrap();
    let RecordedCommand::ClaimPausingAutoDraw { token, command } = last.command.clone() else {
        panic!("the claim pauses auto-draw");
    };
    last.command = RecordedCommand::Device { token, command };
    let (version, at) = (last.version, last.at);
    table.records.push(JournalRecord {
        version,
        at,
        command: RecordedCommand::Device {
            token: table.host.clone(),
            command: Command::Pause,
        },
        random: Vec::new(),
    });
    let replayed = SessionService::replay(&table.records).expect("old journal replays");
    assert_eq!(
        replayed.session().game_phase(),
        bingo_domain::GamePhase::Paused
    );
    assert_eq!(
        replayed.session().claims(),
        table.service.session().claims()
    );
}
