mod support;

use std::collections::{BTreeMap, BTreeSet};

use bingo_protocol::{
    ClaimStatus, Command, ErrorCode, Event, Figure, GamePhase, HeldCardView, ServerMessage,
    ViewRole,
};
use serde_json::json;
use support::*;

struct Card {
    id: u32,
    holder: u32,
    rows: Vec<Vec<u8>>,
}

impl Card {
    fn from(held: &HeldCardView) -> Self {
        Self {
            id: held.card.id,
            holder: held.player,
            rows: held
                .card
                .layout
                .iter()
                .map(|row| row.iter().flatten().copied().collect())
                .collect(),
        }
    }

    fn numbers(&self) -> impl Iterator<Item = u8> + '_ {
        self.rows.iter().flatten().copied()
    }

    fn completes(&self, figure: Figure, drawn: &BTreeSet<u8>) -> bool {
        let full = |row: &Vec<u8>| row.iter().all(|number| drawn.contains(number));
        match figure {
            Figure::Line => self.rows.iter().any(full),
            Figure::Bingo => self.rows.iter().all(full),
        }
    }
}

async fn draw_ball(host: &mut Device) -> u8 {
    host.command(Command::DrawBall).await;
    host.expect_event(|event| match event {
        Event::BallDrawn { number, .. } => Some(number),
        _ => None,
    })
    .await
}

async fn claim_figure(
    figure: Figure,
    host: &mut Device,
    players: &mut BTreeMap<u32, Device>,
    cards: &[Card],
    drawn: &mut BTreeSet<u8>,
) -> u32 {
    let winner = loop {
        if let Some(card) = cards.iter().find(|card| card.completes(figure, drawn)) {
            break card;
        }
        drawn.insert(draw_ball(host).await);
    };
    let player = players.get_mut(&winner.holder).unwrap();
    for number in winner.numbers().filter(|number| drawn.contains(number)) {
        match player
            .request(Command::Mark {
                card: winner.id,
                number,
            })
            .await
        {
            Ok(()) | Err(ErrorCode::InvalidValue) => {}
            Err(code) => panic!("mark rejected with {code:?}"),
        }
    }
    player
        .command(Command::Claim {
            card: winner.id,
            figure,
        })
        .await;
    let suggested = host
        .expect_event(|event| match event {
            Event::SuggestedWinners { figure: f, claims } if f == figure => Some(claims),
            _ => None,
        })
        .await;
    assert!(!suggested.is_empty());
    host.command(Command::Resolve {
        figure,
        claims: suggested.clone(),
    })
    .await;
    winner.id
}

#[tokio::test]
async fn a_full_game_survives_a_restart() {
    let dir = TempDir::new();
    let server = TestServer::start(&dir.database()).await;

    let session = server.create().await;
    let display = server
        .join_ok(json!({ "code": session.game_code, "role": "display" }))
        .await;
    let diego = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Diego" }))
        .await;
    let alejandro = server
        .join_ok(json!({ "code": session.game_code, "role": "player", "nickname": "Alejandro" }))
        .await;
    let tablet = server
        .join_ok(
            json!({ "code": session.game_code, "role": "host", "hostCode": session.host_code }),
        )
        .await;

    let (mut host, host_view) = server.device(&session.token).await;
    assert_eq!(host_view.role, ViewRole::Host);
    let (mut screen, screen_view) = server.device(&display.token).await;
    assert_eq!(screen_view.role, ViewRole::Display);
    let (mut second_host, _) = server.device(&tablet.token).await;
    let (mut diego_device, diego_view) = server.device(&diego.token).await;
    let (mut alejandro_device, _) = server.device(&alejandro.token).await;
    assert_eq!(diego_view.public.players.len(), 2);

    let first_available = diego_view.public.available_cards[0].id;
    diego_device
        .command(Command::ReserveCard {
            card: first_available,
        })
        .await;
    diego_device
        .command(Command::QuickPick {
            player: None,
            count: 2,
        })
        .await;
    assert_eq!(
        alejandro_device
            .request(Command::ReserveCard {
                card: first_available
            })
            .await,
        Err(ErrorCode::CardUnavailable)
    );
    alejandro_device
        .command(Command::QuickPick {
            player: None,
            count: 3,
        })
        .await;
    assert_eq!(
        screen.request(Command::DrawBall).await,
        Err(ErrorCode::Forbidden)
    );
    assert_eq!(
        diego_device.request(Command::StartDrawing).await,
        Err(ErrorCode::Forbidden)
    );

    assert_eq!(
        second_host.request(Command::StartDrawing).await,
        Err(ErrorCode::NoPlayersPaid)
    );
    second_host
        .command(Command::SetExtraPot { amount_cents: 50 })
        .await;
    let extra_pot = screen
        .expect_event(|event| match event {
            Event::ExtraPotChanged { amount_cents } => Some(amount_cents),
            _ => None,
        })
        .await;
    assert_eq!(extra_pot, 50);
    for player in [diego.player.unwrap(), alejandro.player.unwrap()] {
        second_host
            .command(Command::SetPaid { player, paid: true })
            .await;
    }
    second_host.command(Command::StartDrawing).await;
    let (_, view) = server.device(&session.token).await;
    let cards: Vec<Card> = view
        .host
        .unwrap()
        .held_cards
        .iter()
        .map(Card::from)
        .collect();
    assert_eq!(cards.len(), 6);

    let mut players = BTreeMap::from([
        (diego.player.unwrap(), diego_device),
        (alejandro.player.unwrap(), alejandro_device),
    ]);
    let mut drawn = BTreeSet::new();
    let line_card = claim_figure(Figure::Line, &mut host, &mut players, &cards, &mut drawn).await;
    let bingo_card = claim_figure(Figure::Bingo, &mut host, &mut players, &cards, &mut drawn).await;

    let mut probability_updates = 0;
    let settlement = screen
        .expect(|message| match message {
            ServerMessage::Probabilities { .. } => {
                probability_updates += 1;
                None
            }
            ServerMessage::Event {
                event: Event::GameFinished { settlement, .. },
            } => Some(settlement),
            _ => None,
        })
        .await;
    assert!(probability_updates > 0);
    assert_eq!(settlement.pool_cents, 650);
    let paid: u32 = settlement.payouts.iter().map(|p| p.amount_cents).sum();
    assert_eq!(
        paid + settlement.host_share_cents + settlement.carry_over_cents,
        650
    );
    assert!(
        settlement
            .payouts
            .iter()
            .any(|p| p.card == line_card && p.figure == Figure::Line)
    );
    assert!(
        settlement
            .payouts
            .iter()
            .any(|p| p.card == bingo_card && p.figure == Figure::Bingo)
    );

    let (_, before_restart) = server.device(&display.token).await;
    let marks_before: BTreeMap<u32, Vec<u8>> = {
        let (_, view) = server.device(&diego.token).await;
        view.own_cards
            .into_iter()
            .map(|card| (card.id, card.marks))
            .collect()
    };
    drop((host, screen, second_host, players));
    server.stop().await;

    let server = TestServer::start(&dir.database()).await;
    let (mut host, host_view) = server.device(&session.token).await;
    let (_, tablet_view) = server.device(&tablet.token).await;
    let (_, screen_view) = server.device(&display.token).await;
    let (_, diego_view) = server.device(&diego.token).await;
    let (_, alejandro_view) = server.device(&alejandro.token).await;

    assert_eq!(host_view.role, ViewRole::Host);
    assert_eq!(tablet_view.role, ViewRole::Host);
    assert_eq!(screen_view.public.game, before_restart.public.game);
    assert_eq!(screen_view.public.stats, before_restart.public.stats);
    assert_eq!(screen_view.public.game.phase, GamePhase::Finished);
    assert_eq!(screen_view.public.stats.games_played, 1);
    assert!(
        screen_view
            .public
            .game
            .claims
            .iter()
            .any(|claim| claim.status == ClaimStatus::Won)
    );
    assert_eq!(diego_view.me, diego.player);
    assert_eq!(alejandro_view.me, alejandro.player);
    let marks_after: BTreeMap<u32, Vec<u8>> = diego_view
        .own_cards
        .into_iter()
        .map(|card| (card.id, card.marks))
        .collect();
    assert_eq!(marks_after, marks_before);

    host.command(Command::OpenNextGame).await;
    let (_, next) = server.device(&display.token).await;
    assert_eq!(next.public.game.number, 2);
    assert_eq!(next.public.game.phase, GamePhase::CardSelection);
    server.stop().await;
}
