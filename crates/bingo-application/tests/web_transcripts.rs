mod support;

use std::path::PathBuf;

use bingo_application::{Applied, Notice, Role, TokenHash};
use bingo_domain::{CardId, Figure as DomainFigure, WinProbabilityEstimator};
use bingo_protocol::{
    CardStyle, Command, Currency, Event, Figure, JoinRole, ServerMessage, SessionView,
};
use serde::Serialize;
use support::*;

const FIXTURE: &str = "../../web/tests/fixtures/session-transcript.json";
const UPDATE_VARIABLE: &str = "UPDATE_WEB_FIXTURES";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Transcript {
    label: &'static str,
    messages: Vec<ServerMessage>,
    final_view: SessionView,
}

struct Device {
    label: &'static str,
    token: TokenHash,
    role: Role,
    messages: Vec<ServerMessage>,
}

struct Recorder {
    table: Table,
    devices: Vec<Device>,
    estimator: WinProbabilityEstimator,
}

impl Recorder {
    fn watch(&mut self, label: &'static str, token: TokenHash, role: Role) {
        let notices = self.table.service.connect(&token, self.table.now).unwrap();
        let view = self.table.view(&token);
        self.devices.push(Device {
            label,
            token,
            role,
            messages: vec![ServerMessage::Snapshot {
                view: Box::new(view),
            }],
        });
        self.deliver(&notices, false);
    }

    fn deliver(&mut self, notices: &[Notice], resync: bool) {
        for device in &mut self.devices {
            for notice in notices {
                if notice.audience.includes(device.role) {
                    device.messages.push(ServerMessage::Event {
                        event: notice.event.clone(),
                    });
                }
            }
        }
        if resync {
            for device in &mut self.devices {
                let view = self.table.service.view_for(&device.token).unwrap();
                device.messages.push(ServerMessage::Snapshot {
                    view: Box::new(view),
                });
            }
        }
    }

    fn applied<T>(&mut self, applied: &Applied<T>) {
        self.deliver(&applied.notices, applied.resync);
        let probabilities = applied.notices.iter().any(|notice| {
            matches!(
                notice.event,
                Event::BallDrawn { .. } | Event::FigureResolved { .. }
            )
        });
        if probabilities {
            self.estimate();
        }
    }

    fn estimate(&mut self) {
        let Some(job) = self.table.service.probability_job() else {
            return;
        };
        let mut random = SeededRandom::new(self.table.drawn() as u64);
        let Some(result) = job.run(&self.estimator, &mut random) else {
            return;
        };
        if self.table.service.accept_probabilities(result.clone()) {
            for device in self
                .devices
                .iter_mut()
                .filter(|device| device.role == Role::Display)
            {
                device.messages.push(ServerMessage::Probabilities {
                    game: result.game,
                    after_ball: result.after_ball,
                    probabilities: result.view.clone(),
                });
            }
        }
    }

    fn run(&mut self, token: &TokenHash, command: Command) -> bool {
        match self.table.run(token, command) {
            Ok(applied) => {
                self.applied(&applied);
                true
            }
            Err(_) => false,
        }
    }

    fn host(&mut self, command: Command) {
        let host = self.table.host.clone();
        let description = format!("{command:?}");
        assert!(self.run(&host, command), "{description} was rejected");
    }

    fn digital_card_with(&self, figure: DomainFigure) -> Option<CardId> {
        let session = self.table.service.session();
        session
            .game_cards()
            .filter(|played| !played.on_paper)
            .map(|played| played.id)
            .find(|card| {
                let progress = session.card_progress(*card).unwrap();
                match figure {
                    DomainFigure::Line => progress.line == 100,
                    DomainFigure::Bingo => progress.bingo == 100,
                }
            })
    }

    fn draw_until_digital(&mut self, figure: DomainFigure) -> CardId {
        loop {
            if let Some(card) = self.digital_card_with(figure) {
                return card;
            }
            self.host(Command::DrawBall);
        }
    }

    fn claim_and_resolve(&mut self, card: CardId, figure: Figure) {
        let token = self.table.holder_token(card);
        let session = self.table.service.session();
        let numbers: Vec<u8> = session
            .card(card)
            .unwrap()
            .numbers()
            .intersection(session.drum().drawn())
            .iter()
            .map(|number| number.value())
            .collect();
        for number in numbers {
            self.run(
                &token,
                Command::Mark {
                    card: card.value(),
                    number,
                },
            );
        }
        assert!(self.run(
            &token,
            Command::Claim {
                card: card.value(),
                figure,
            },
        ));
        let suggested = match figure {
            Figure::Line => {
                self.table
                    .view(&self.table.host.clone())
                    .host
                    .unwrap()
                    .suggested_line
            }
            Figure::Bingo => {
                self.table
                    .view(&self.table.host.clone())
                    .host
                    .unwrap()
                    .suggested_bingo
            }
        };
        self.host(Command::Resolve {
            figure,
            claims: suggested,
        });
    }

    fn transcripts(self) -> Vec<Transcript> {
        self.devices
            .into_iter()
            .map(|device| Transcript {
                label: device.label,
                final_view: self.table.service.view_for(&device.token).unwrap(),
                messages: device.messages,
            })
            .collect()
    }
}

fn record_session() -> Vec<Transcript> {
    let mut recorder = Recorder {
        table: Table::seeded(21),
        devices: Vec::new(),
        estimator: WinProbabilityEstimator::new(50),
    };
    let host = recorder.table.host.clone();
    recorder.watch("host", host, Role::Host);
    let display = recorder.table.display();
    recorder.watch("display", display, Role::Display);

    let (diego_token, applied) = recorder
        .table
        .join(JoinRole::Player, Some("Diego"), None)
        .unwrap();
    let diego = applied.value.player.unwrap();
    recorder.table.players.insert(diego, diego_token.clone());
    recorder.applied(&applied);
    recorder.watch("diego", diego_token.clone(), Role::Player(diego));

    let (alejandro_token, applied) = recorder
        .table
        .join(JoinRole::Player, Some("Alejandro"), None)
        .unwrap();
    let alejandro = applied.value.player.unwrap();
    recorder
        .table
        .players
        .insert(alejandro, alejandro_token.clone());
    recorder.applied(&applied);
    let alejandro_connected = recorder
        .table
        .service
        .connect(&alejandro_token, recorder.table.now)
        .unwrap();
    recorder.deliver(&alejandro_connected, false);

    recorder.run(
        &diego_token,
        Command::QuickPick {
            player: None,
            count: 3,
        },
    );
    let available: Vec<u32> = recorder
        .table
        .view(&alejandro_token)
        .public
        .available_cards
        .iter()
        .map(|card| card.id)
        .take(2)
        .collect();
    for card in &available {
        recorder.run(&alejandro_token, Command::ReserveCard { card: *card });
    }
    recorder.run(
        &alejandro_token,
        Command::ReleaseCard { card: available[1] },
    );

    recorder.host(Command::AddPlayer {
        nickname: "Carmen".into(),
    });
    let carmen = recorder
        .table
        .service
        .session()
        .players()
        .find(|player| player.name.as_str() == "Carmen")
        .unwrap()
        .id;
    recorder.host(Command::RegisterPhysicalCard {
        player: carmen.value(),
        layout: physical_layout(),
    });
    recorder.host(Command::GenerateLinkCode {
        player: carmen.value(),
    });
    let code = recorder
        .table
        .view(&recorder.table.host.clone())
        .host
        .unwrap()
        .link_codes[0]
        .code
        .clone();
    let (carmen_token, applied) = recorder.table.link(&code).unwrap();
    recorder.table.players.insert(carmen, carmen_token.clone());
    recorder.applied(&applied);
    recorder.watch("carmen", carmen_token, Role::Player(carmen));

    recorder.host(Command::ChangeConfiguration {
        price_cents: 150,
        line_percentage: 25,
        bingo_percentage: 65,
        currency: Currency::Eur,
        rounding: true,
    });
    recorder.host(Command::AddSeries { count: 1 });
    recorder.host(Command::SetPlayerStage { visible: false });
    recorder.run(
        &diego_token,
        Command::SetResting {
            player: diego.value(),
            resting: true,
        },
    );
    recorder.run(
        &diego_token,
        Command::SetResting {
            player: diego.value(),
            resting: false,
        },
    );
    recorder.host(Command::RenamePlayer {
        player: alejandro.value(),
        nickname: "Ale".into(),
    });

    recorder.run(
        &diego_token,
        Command::SetCardStyle {
            player: diego.value(),
            style: CardStyle::SlotMachine,
        },
    );
    recorder.host(Command::SetExtraPot { amount_cents: 13 });
    for player in [diego, alejandro, carmen] {
        recorder.host(Command::SetPaid {
            player: player.value(),
            paid: true,
        });
    }
    recorder.host(Command::StartDrawing);
    recorder.host(Command::SetAutoDraw {
        interval_seconds: Some(5),
    });
    recorder.host(Command::SetAutoDraw {
        interval_seconds: None,
    });
    recorder.host(Command::DrawBall);
    let early = recorder.table.service.session().cards_of(diego)[0];
    recorder.run(
        &diego_token,
        Command::Claim {
            card: early.value(),
            figure: Figure::Line,
        },
    );
    recorder.host(Command::RejectClaim { claim: 1 });
    let line = recorder.draw_until_digital(DomainFigure::Line);
    let paper = recorder.table.service.session().cards_of(carmen)[0];
    recorder.host(Command::Claim {
        card: paper.value(),
        figure: Figure::Line,
    });
    recorder.claim_and_resolve(line, Figure::Line);
    let bingo = recorder.draw_until_digital(DomainFigure::Bingo);
    let holder = recorder.table.holder_token(bingo);
    recorder.run(
        &holder,
        Command::Unmark {
            card: bingo.value(),
            number: recorder.table.service.session().drum().history()[0].value(),
        },
    );
    recorder.claim_and_resolve(bingo, Figure::Bingo);
    recorder.host(Command::CorrectWinners {
        line: vec![line.value()],
        bingo: vec![bingo.value()],
    });
    recorder.host(Command::RegenerateHostCode);

    recorder.host(Command::OpenNextGame);
    recorder.host(Command::RemovePlayer {
        player: alejandro.value(),
    });
    let diego_gone = recorder
        .table
        .service
        .disconnect(&diego_token, recorder.table.now);
    recorder.deliver(&diego_gone, false);
    let diego_back = recorder
        .table
        .service
        .connect(&diego_token, recorder.table.now)
        .unwrap();
    recorder.deliver(&diego_back, false);
    recorder.host(Command::CloseSessionWithGala);

    recorder.transcripts()
}

#[test]
fn web_session_transcripts_are_up_to_date() {
    let transcripts = record_session();
    for transcript in &transcripts {
        assert!(
            transcript.messages.len() > 20,
            "{} saw too little",
            transcript.label
        );
    }
    let generated = serde_json::to_string(&transcripts).unwrap() + "\n";
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(FIXTURE);
    if std::env::var_os(UPDATE_VARIABLE).is_some() {
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(&path, generated).unwrap();
        return;
    }
    let stored = std::fs::read_to_string(&path).unwrap_or_default();
    assert!(
        stored == generated,
        "web transcripts are outdated; run `{UPDATE_VARIABLE}=1 cargo test -p bingo-application --test web_transcripts`"
    );
}
