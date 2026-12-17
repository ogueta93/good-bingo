mod support;

use bingo_application::{AppError, Applied, Audience};
use bingo_domain::{Figure as DomainFigure, GamePhase, SessionError};
use bingo_protocol::{AutoDrawView, Command, Event, Figure};
use support::*;

fn drawing_table() -> Table {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 2);
    table.quick_pick(alejandro, 2);
    table.host(Command::StartDrawing);
    table
}

fn auto(table: &mut Table, interval_seconds: Option<u32>) -> Result<(), AppError> {
    let host = table.host.clone();
    table
        .run(&host, Command::SetAutoDraw { interval_seconds })
        .map(|_| ())
}

fn next_draw_at(table: &Table) -> Option<u64> {
    table.service.next_auto_draw_at().map(|at| at.millis())
}

#[test]
fn a_manual_draw_restarts_the_countdown() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    table.advance(3);
    table.host(Command::DrawBall);
    assert_eq!(
        next_draw_at(&table),
        Some(table.now.plus_seconds(5).millis())
    );
}

#[test]
fn balls_are_drawn_each_time_the_interval_elapses() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    table.advance(4);
    assert!(table.tick().is_none());
    assert_eq!(table.drawn(), 0);
    for expected in 1..=3 {
        table.advance(1);
        let applied = table.tick().expect("due draw");
        assert!(
            events(&applied)
                .iter()
                .any(|event| matches!(event, Event::BallDrawn { .. }))
        );
        assert_eq!(table.drawn(), expected);
        table.advance(4);
        assert!(table.tick().is_none());
    }
}

#[test]
fn intervals_outside_3_to_60_seconds_are_rejected() {
    let mut table = drawing_table();
    for interval in [0, 2, 61] {
        assert_eq!(
            auto(&mut table, Some(interval)),
            Err(AppError::InvalidInterval)
        );
    }
    assert!(auto(&mut table, Some(3)).is_ok());
    assert!(auto(&mut table, Some(60)).is_ok());
}

#[test]
fn switching_auto_draw_off_stops_drawing() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    auto(&mut table, None).unwrap();
    assert_eq!(next_draw_at(&table), None);
    table.advance(30);
    assert!(table.tick().is_none());
    assert_eq!(table.drawn(), 0);
    table.host(Command::DrawBall);
    assert_eq!(table.drawn(), 1);
}

#[test]
fn every_auto_draw_setting_reaches_everyone() {
    let mut table = drawing_table();
    let host = table.host.clone();
    let announced = |table: &mut Table, interval_seconds: Option<u32>| {
        let applied = table
            .run(&host, Command::SetAutoDraw { interval_seconds })
            .unwrap();
        events(&applied).into_iter().find_map(|event| match event {
            Event::AutoDrawChanged { auto_draw } => Some(auto_draw),
            _ => None,
        })
    };
    let on = announced(&mut table, Some(5)).expect("switching on is announced");
    assert_eq!(on.interval_seconds, Some(5));
    let off = announced(&mut table, None).expect("switching off is announced");
    assert_eq!(
        off,
        AutoDrawView {
            interval_seconds: None,
            next_draw_at: None,
        }
    );
}

#[test]
fn pausing_suspends_and_resuming_restarts_the_full_interval() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    table.advance(2);
    table.host(Command::Pause);
    assert_eq!(next_draw_at(&table), None);
    table.advance(30);
    assert!(table.tick().is_none());

    table.host(Command::Resume);
    assert_eq!(
        next_draw_at(&table),
        Some(table.now.plus_seconds(5).millis())
    );
    table.advance(5);
    assert!(table.tick().is_some());
}

#[test]
fn auto_draw_switches_off_when_the_drum_is_empty() {
    let mut table = drawing_table();
    auto(&mut table, Some(3)).unwrap();
    while !table.service.session().drum().is_empty() {
        table.advance(3);
        table.tick().expect("due draw");
    }
    assert_eq!(table.drawn(), 90);
    assert_eq!(next_draw_at(&table), None);
    assert_eq!(
        table.view(&table.host).public.auto_draw,
        AutoDrawView {
            interval_seconds: None,
            next_draw_at: None
        }
    );
}

#[test]
fn auto_draw_is_off_when_the_game_finishes_and_in_the_next_game() {
    let mut table = drawing_table();
    auto(&mut table, Some(10)).unwrap();
    table.win(Figure::Line);
    table.win(Figure::Bingo);
    assert_eq!(next_draw_at(&table), None);
    assert_eq!(
        table.view(&table.host).public.auto_draw.interval_seconds,
        None
    );

    table.host(Command::OpenNextGame);
    assert_eq!(
        auto(&mut table, Some(5)),
        Err(AppError::Domain(SessionError::InvalidSessionState))
    );
    table.host(Command::StartDrawing);
    assert_eq!(
        table.view(&table.host).public.auto_draw.interval_seconds,
        None
    );
}

#[test]
fn every_view_shows_the_auto_draw_state() {
    let mut table = drawing_table();
    let display = table.display();
    let host = table.host.clone();
    let applied = table
        .run(
            &host,
            Command::SetAutoDraw {
                interval_seconds: Some(8),
            },
        )
        .unwrap();
    let expected = AutoDrawView {
        interval_seconds: Some(8),
        next_draw_at: Some(table.now.plus_seconds(8).millis()),
    };
    assert_eq!(table.view(&display).public.auto_draw, expected);
    assert!(applied.notices.iter().any(|notice| {
        notice.audience == Audience::All
            && notice.event
                == Event::AutoDrawChanged {
                    auto_draw: expected,
                }
    }));
}

#[test]
fn ticks_do_nothing_without_auto_draw() {
    let mut table = drawing_table();
    table.advance(600);
    assert!(table.tick().is_none());
}

fn phase(table: &Table) -> GamePhase {
    table.service.session().game_phase()
}

fn claim_line(table: &mut Table) -> Applied<()> {
    let card = table.draw_until(DomainFigure::Line);
    table.mark_drawn(card);
    let token = table.holder_token(card);
    table
        .run(
            &token,
            Command::Claim {
                card: card.value(),
                figure: Figure::Line,
            },
        )
        .unwrap()
}

#[test]
fn a_claim_during_auto_draw_pauses_the_game() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    let applied = claim_line(&mut table);
    let announced = events(&applied);
    assert!(
        announced
            .iter()
            .any(|event| matches!(event, Event::ClaimSubmitted { .. }))
    );
    assert!(announced.contains(&Event::GamePaused));
    assert_eq!(phase(&table), GamePhase::Paused);
    assert_eq!(next_draw_at(&table), None);
    assert_eq!(
        table.view(&table.host).public.auto_draw.interval_seconds,
        Some(5)
    );
    table.advance(30);
    assert!(table.tick().is_none());
}

#[test]
fn a_claim_during_manual_drawing_does_not_pause() {
    let mut table = drawing_table();
    let applied = claim_line(&mut table);
    assert!(!events(&applied).contains(&Event::GamePaused));
    assert_eq!(phase(&table), GamePhase::Drawing);
    table.host(Command::DrawBall);
}

#[test]
fn a_host_claim_during_auto_draw_pauses_the_game() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    let card = table.draw_until(DomainFigure::Line);
    table.host(Command::Claim {
        card: card.value(),
        figure: Figure::Line,
    });
    assert_eq!(phase(&table), GamePhase::Paused);
}

#[test]
fn a_second_claim_at_the_same_ball_keeps_the_game_paused() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    claim_line(&mut table);
    let other = table
        .service
        .session()
        .game_cards()
        .map(|played| played.id)
        .last()
        .unwrap();
    table.host(Command::Claim {
        card: other.value(),
        figure: Figure::Bingo,
    });
    assert_eq!(phase(&table), GamePhase::Paused);
    assert_eq!(table.service.session().claims().len(), 2);
}

#[test]
fn resuming_after_a_claim_restarts_the_full_interval() {
    let mut table = drawing_table();
    auto(&mut table, Some(5)).unwrap();
    claim_line(&mut table);
    table.host(Command::Resume);
    assert_eq!(
        next_draw_at(&table),
        Some(table.now.plus_seconds(5).millis())
    );
}
