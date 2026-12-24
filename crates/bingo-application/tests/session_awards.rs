mod support;

use bingo_application::{AppError, SessionService};
use bingo_domain::{Award, AwardFigure, AwardKind as DomainAwardKind, PlayerId, SessionError};
use bingo_protocol::{
    AwardFigureView, AwardKind, AwardView, Command, Event, Figure, GalaView, PROTOCOL_VERSION,
};
use support::*;

const GALA_SEED: u64 = 2;

struct Gala {
    table: Table,
    alejandro: PlayerId,
    closing_events: Vec<Event>,
}

fn release_own_cards(table: &mut Table, player: PlayerId, count: usize) {
    let token = table.players[&player].clone();
    for card in table
        .service
        .session()
        .cards_of(player)
        .into_iter()
        .take(count)
    {
        table
            .run(&token, Command::ReleaseCard { card: card.value() })
            .unwrap();
    }
}

fn three_finished_games(seed: u64) -> (Table, PlayerId) {
    let mut table = Table::seeded(seed);
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 4);
    table.quick_pick(alejandro, 4);
    release_own_cards(&mut table, alejandro, 2);
    let host_released = table.service.session().cards_of(diego)[0];
    table.host(Command::ReleaseCard {
        card: host_released.value(),
    });
    for game in 0..3 {
        if game > 0 {
            table.host(Command::OpenNextGame);
        }
        table.start_drawing();
        table.win(Figure::Line);
        table.win(Figure::Bingo);
    }
    (table, alejandro)
}

fn closed_after_three_games(seed: u64) -> Gala {
    let (mut table, alejandro) = three_finished_games(seed);
    let closing_events = events(&table.host(Command::CloseSessionWithGala));
    Gala {
        table,
        alejandro,
        closing_events,
    }
}

fn gala_view(table: &Table) -> Option<GalaView> {
    table.view(&table.host.clone()).public.gala
}

fn figure_view(figure: AwardFigure) -> AwardFigureView {
    match figure {
        AwardFigure::Count(count) => AwardFigureView::Count { count },
        AwardFigure::Amount(amount) => AwardFigureView::Amount {
            cents: u32::try_from(amount.cents()).unwrap(),
        },
        AwardFigure::Balls(balls) => AwardFigureView::Balls { balls },
        AwardFigure::TimesTenths(tenths) => AwardFigureView::Times { tenths },
    }
}

fn assert_view_of(view: &AwardView, award: &Award, table: &Table) {
    assert_eq!(format!("{:?}", view.kind), format!("{:?}", award.kind));
    assert_eq!(
        view.winners,
        award
            .winners
            .iter()
            .map(|player| player.value())
            .collect::<Vec<_>>()
    );
    assert_eq!(view.figure, figure_view(award.figure));
    match award.card {
        Some(card) => {
            let shown = view.card.as_ref().expect("the cursed card is shown");
            assert_eq!(shown.id, card.value());
            let layout = table.service.session().card(card).unwrap().layout();
            assert_eq!(
                shown.layout,
                layout
                    .iter()
                    .map(|row| row.to_vec())
                    .collect::<Vec<Vec<Option<u8>>>>()
            );
        }
        None => assert_eq!(view.card, None),
    }
}

#[test]
fn the_gala_view_shows_the_drawn_awards_and_podium() {
    let gala = closed_after_three_games(GALA_SEED);
    let table = &gala.table;
    let session = table.service.session();
    let drawn = session.gala().unwrap();
    let view = gala_view(table).unwrap();

    assert_eq!(view.awards.len(), drawn.awards.len());
    for (shown, award) in view.awards.iter().zip(&drawn.awards) {
        assert_view_of(shown, award, table);
    }
    assert!(
        view.awards
            .iter()
            .any(|award| award.kind == AwardKind::CursedCard)
    );
    let podium: Vec<(u32, u32)> = view
        .podium
        .iter()
        .map(|place| (place.player, place.won_cents))
        .collect();
    let expected: Vec<(u32, u32)> = drawn
        .podium
        .iter()
        .map(|place| {
            (
                place.player.value(),
                u32::try_from(place.won.cents()).unwrap(),
            )
        })
        .collect();
    assert_eq!(podium, expected);
    assert!(!podium.is_empty());
}

#[test]
fn only_the_player_own_releases_count_for_the_awards() {
    let gala = closed_after_three_games(GALA_SEED);
    let indecisive = gala
        .table
        .service
        .session()
        .awards()
        .into_iter()
        .find(|award| award.kind == DomainAwardKind::Indecisive)
        .unwrap();

    assert_eq!(indecisive.winners, vec![gala.alejandro]);
    assert_eq!(indecisive.figure, AwardFigure::Count(2));
}

#[test]
fn the_closing_event_carries_the_gala() {
    let gala = closed_after_three_games(GALA_SEED);
    let view = gala_view(&gala.table);

    assert!(view.is_some());
    assert!(
        gala.closing_events
            .contains(&Event::SessionClosed { gala: view })
    );
}

#[test]
fn a_plain_close_has_no_gala() {
    let (mut table, _) = three_finished_games(GALA_SEED);

    let closing = events(&table.host(Command::CloseSession));

    assert!(closing.contains(&Event::SessionClosed { gala: None }));
    assert_eq!(gala_view(&table), None);
    assert!(table.records.last().unwrap().random.is_empty());
}

#[test]
fn the_gala_is_refused_before_any_finished_game() {
    let mut table = Table::seeded(30);
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 2);
    let host = table.host.clone();

    let error = table.run(&host, Command::CloseSessionWithGala).unwrap_err();

    assert_eq!(error, AppError::Domain(SessionError::InvalidSessionState));
    assert!(!table.view(&host).public.closed);
}

#[test]
fn a_replay_restores_the_same_gala() {
    let gala = closed_after_three_games(GALA_SEED);
    let table = &gala.table;
    assert!(!table.records.last().unwrap().random.is_empty());

    let replayed = SessionService::replay(&table.records).unwrap();

    assert_eq!(replayed.session().gala(), table.service.session().gala());
    assert_eq!(
        replayed.view_for(&table.host).unwrap().public.gala,
        gala_view(table)
    );
}

#[test]
fn the_protocol_version_reflects_private_verdicts_and_heartbeats() {
    assert_eq!(PROTOCOL_VERSION, 12);
}
