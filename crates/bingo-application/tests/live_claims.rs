mod support;

use bingo_application::Role;
use bingo_domain::{CardId, PlayerId};
use bingo_protocol::{ClaimStatus, Command, ErrorCode, Event, Figure};
use support::*;

struct Game {
    table: Table,
    diego: PlayerId,
    card: CardId,
}

fn game() -> Game {
    let mut table = Table::new();
    let (_, diego) = table.player("Diego");
    let (_, alejandro) = table.player("Alejandro");
    table.quick_pick(diego, 1);
    table.quick_pick(alejandro, 1);
    table.start_drawing();
    table.host(Command::DrawBall);
    let card = table
        .service
        .session()
        .game_cards()
        .find(|played| played.holder == diego)
        .unwrap()
        .id;
    Game { table, diego, card }
}

fn wrong_line(game: &mut Game) -> u32 {
    game.table.claim(game.card, Figure::Line)
}

fn error_of(result: Result<impl Sized, bingo_application::AppError>) -> ErrorCode {
    result.err().unwrap().code()
}

#[test]
fn only_the_host_learns_the_verdict_of_a_waiting_claim() {
    let mut game = game();
    let token = game.table.holder_token(game.card);
    let applied = game
        .table
        .run(
            &token,
            Command::Claim {
                card: game.card.value(),
                figure: Figure::Line,
            },
        )
        .unwrap();

    let player = Role::Player(game.diego);
    for (role, verdict) in [
        (Role::Host, Some(false)),
        (Role::Display, None),
        (player, None),
    ] {
        let submitted: Vec<_> = seen_by(&applied, role)
            .into_iter()
            .filter_map(|event| match event {
                Event::ClaimSubmitted { claim } => Some(claim),
                _ => None,
            })
            .collect();
        assert_eq!(submitted.len(), 1, "{role:?}");
        assert_eq!(submitted[0].correct, verdict, "{role:?}");
        assert_eq!(submitted[0].status, ClaimStatus::Pending);
        assert_eq!(submitted[0].player, game.diego.value());
        assert_eq!(
            game.table.service.public_view(role).game.claims,
            submitted,
            "{role:?}"
        );
    }

    let claim = game.table.service.session().claims()[0].id.value();
    game.table.host(Command::RejectClaim { claim });
    let rejected = game.table.service.public_view(player);
    assert_eq!(rejected.game.claims[0].correct, Some(false));
}

#[test]
fn the_host_discards_a_wrong_claim_in_front_of_everyone() {
    let mut game = game();
    let claim = wrong_line(&mut game);

    let applied = game.table.host(Command::RejectClaim { claim });

    let rejected = seen_by(&applied, Role::Player(game.diego))
        .into_iter()
        .find_map(|event| match event {
            Event::ClaimRejected { claim } => Some(claim),
            _ => None,
        })
        .unwrap();
    assert_eq!(rejected.id, claim);
    assert_eq!(rejected.status, ClaimStatus::Rejected);
    let host_view = game.table.view(&game.table.host.clone());
    assert_eq!(
        host_view.public.game.claims[0].status,
        ClaimStatus::Rejected
    );
    assert!(host_view.public.game.line_open);
    assert!(host_view.host.unwrap().suggested_line.is_empty());
}

#[test]
fn only_hosts_reject_claims() {
    let mut game = game();
    let claim = wrong_line(&mut game);
    let token = game.table.holder_token(game.card);

    let result = game.table.run(&token, Command::RejectClaim { claim });

    assert_eq!(error_of(result), ErrorCode::Forbidden);
}

#[test]
fn awarding_a_wrong_claim_is_refused() {
    let mut game = game();
    let claim = wrong_line(&mut game);
    let host = game.table.host.clone();

    let result = game.table.run(
        &host,
        Command::Resolve {
            figure: Figure::Line,
            claims: vec![claim],
        },
    );

    assert_eq!(error_of(result), ErrorCode::ClaimNotCorrect);
}

#[test]
fn bingo_waits_for_the_line() {
    let mut game = game();
    let token = game.table.holder_token(game.card);
    let host = game.table.host.clone();
    let bingo = Command::Claim {
        card: game.card.value(),
        figure: Figure::Bingo,
    };

    assert_eq!(
        error_of(game.table.run(&token, bingo.clone())),
        ErrorCode::LineStillOpen
    );
    assert_eq!(
        error_of(game.table.run(&host, bingo)),
        ErrorCode::LineStillOpen
    );
}

#[test]
fn undrawn_numbers_can_be_marked() {
    let mut game = game();
    let token = game.table.holder_token(game.card);
    let drawn = game.table.service.session().drum().drawn();
    let undrawn = game
        .table
        .service
        .session()
        .card(game.card)
        .unwrap()
        .numbers()
        .iter()
        .find(|number| !drawn.contains(*number))
        .unwrap();

    game.table
        .run(
            &token,
            Command::Mark {
                card: game.card.value(),
                number: undrawn.value(),
            },
        )
        .unwrap();

    let view = game.table.view(&token);
    assert!(view.own_cards[0].marks.contains(&undrawn.value()));
}

fn undrawn_number(game: &Game) -> u8 {
    let session = game.table.service.session();
    session
        .card(game.card)
        .unwrap()
        .numbers()
        .difference(session.drum().drawn())
        .iter()
        .next()
        .unwrap()
        .value()
}

#[test]
fn a_card_under_review_cannot_be_marked() {
    let mut game = game();
    wrong_line(&mut game);
    let token = game.table.holder_token(game.card);
    let number = undrawn_number(&game);

    let result = game.table.run(
        &token,
        Command::Mark {
            card: game.card.value(),
            number,
        },
    );

    assert_eq!(error_of(result), ErrorCode::CardUnderReview);
}

#[test]
fn a_rejection_tells_the_holder_how_the_marks_were_corrected() {
    let mut game = game();
    let token = game.table.holder_token(game.card);
    let undrawn = undrawn_number(&game);
    game.table
        .run(
            &token,
            Command::Mark {
                card: game.card.value(),
                number: undrawn,
            },
        )
        .unwrap();
    let claim = wrong_line(&mut game);

    let applied = game.table.host(Command::RejectClaim { claim });

    let unmarked = Event::NumberUnmarked {
        card: game.card.value(),
        number: undrawn,
    };
    assert!(seen_by(&applied, Role::Player(game.diego)).contains(&unmarked));
    assert!(!seen_by(&applied, Role::Display).contains(&unmarked));
    let view = game.table.view(&token);
    assert!(!view.own_cards[0].marks.contains(&undrawn));
}

#[test]
fn claims_show_the_marks_of_the_caller() {
    let mut game = game();
    let token = game.table.holder_token(game.card);
    let undrawn = undrawn_number(&game);
    game.table
        .run(
            &token,
            Command::Mark {
                card: game.card.value(),
                number: undrawn,
            },
        )
        .unwrap();

    wrong_line(&mut game);

    let claim = game.table.view(&game.table.host.clone()).public.game.claims[0].clone();
    assert_eq!(claim.marks, vec![undrawn]);
}
