mod support;

use bingo_application::Role;
use bingo_domain::{CardId, Figure as DomainFigure, PlayerId};
use bingo_protocol::{CardView, Command, Event, Figure, PROTOCOL_VERSION};
use support::*;

fn ids(cards: &[CardView]) -> Vec<u32> {
    cards.iter().map(|card| card.id).collect()
}

fn started_game() -> Table {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 2);
    table.quick_pick(alejandro, 2);
    table.host(Command::StartDrawing);
    table
}

fn winning_ids_in_view(table: &Table) -> Vec<u32> {
    ids(&table.view(&table.host.clone()).public.game.winning_cards)
}

fn host_claims_and_resolves(table: &mut Table, card: CardId, figure: Figure) -> Vec<Event> {
    let claimed = table.host(Command::Claim {
        card: card.value(),
        figure,
    });
    let claim = events(&claimed)
        .into_iter()
        .find_map(|event| match event {
            Event::ClaimSubmitted { claim } => Some(claim.id),
            _ => None,
        })
        .unwrap();
    table.host(Command::Pause);
    let resolved = table.host(Command::Resolve {
        figure,
        claims: vec![claim],
    });
    seen_by(&resolved, Role::Display)
}

#[test]
fn the_view_lists_no_winning_cards_before_anyone_wins() {
    let table = started_game();

    assert!(winning_ids_in_view(&table).is_empty());
}

#[test]
fn a_resolved_figure_announces_its_winning_cards() {
    let mut table = started_game();
    let card = table.draw_until(DomainFigure::Line);
    table.mark_drawn(card);
    let claim = table.claim(card, Figure::Line);
    table.host(Command::Pause);

    let resolved = table.host(Command::Resolve {
        figure: Figure::Line,
        claims: vec![claim],
    });

    let announced = seen_by(&resolved, Role::Display)
        .into_iter()
        .find_map(|event| match event {
            Event::FigureResolved { winning_cards, .. } => Some(ids(&winning_cards)),
            _ => None,
        })
        .unwrap();
    assert_eq!(announced, vec![card.value()]);
    assert_eq!(winning_ids_in_view(&table), vec![card.value()]);
}

#[test]
fn a_paper_card_can_be_a_winning_card() {
    let mut table = Table::new();
    let added = table.host(Command::AddPlayer {
        nickname: "Carmen".to_owned(),
    });
    let carmen = events(&added)
        .into_iter()
        .find_map(|event| match event {
            Event::PlayerJoined { player } => Some(PlayerId::new(player.id)),
            _ => None,
        })
        .unwrap();
    table.host(Command::RegisterPhysicalCard {
        player: carmen.value(),
        layout: physical_layout(),
    });
    table.host(Command::StartDrawing);
    let card = table.draw_until(DomainFigure::Line);

    let seen = host_claims_and_resolves(&mut table, card, Figure::Line);

    let winner = seen
        .into_iter()
        .find_map(|event| match event {
            Event::FigureResolved { winning_cards, .. } => winning_cards.into_iter().next(),
            _ => None,
        })
        .unwrap();
    assert_eq!(winner.id, card.value());
    assert_eq!(winner.series, None);
}

#[test]
fn a_card_that_won_both_figures_is_listed_once() {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    table.quick_pick(diego, 1);
    table.host(Command::StartDrawing);
    let line = table.win(Figure::Line);
    let bingo = table.win(Figure::Bingo);
    assert_eq!(line, bingo);

    assert_eq!(winning_ids_in_view(&table), vec![bingo.value()]);
}

#[test]
fn a_correction_announces_the_corrected_winning_cards() {
    let mut table = started_game();
    let winner = table.win(Figure::Bingo);

    let corrected = table.host(Command::CorrectWinners {
        line: vec![],
        bingo: vec![winner.value()],
    });

    let announced = seen_by(&corrected, Role::Display)
        .into_iter()
        .find_map(|event| match event {
            Event::GameCorrected { winning_cards, .. } => Some(ids(&winning_cards)),
            _ => None,
        })
        .unwrap();
    assert!(announced.contains(&winner.value()));
}

#[test]
fn the_next_game_starts_without_winning_cards() {
    let mut table = started_game();
    table.win(Figure::Bingo);
    assert!(!winning_ids_in_view(&table).is_empty());

    table.host(Command::OpenNextGame);

    assert!(winning_ids_in_view(&table).is_empty());
}

#[test]
fn the_protocol_version_reflects_the_winning_cards() {
    assert_eq!(PROTOCOL_VERSION, 4);
}
