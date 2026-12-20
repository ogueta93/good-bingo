#![allow(dead_code)]

use bingo_domain::{
    BallNumber, CardId, CardLayout, ClaimId, Figure, Money, PlayerId, PlayerStatus, RandomSource,
    Session, SessionConfig,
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

pub fn euros(cents: u64) -> Money {
    Money::from_cents(cents)
}

pub fn config(price_cents: u64) -> SessionConfig {
    SessionConfig::new(euros(price_cents), 20, 70).unwrap()
}

pub fn new_session(series: u32, random: &mut SeededRandom) -> Session {
    Session::create(config(100), series, random).unwrap().value
}

pub fn join(session: &mut Session, name: &str) -> PlayerId {
    session.join(name).unwrap().value
}

pub fn pay_everyone(session: &mut Session) {
    let payers: Vec<PlayerId> = session
        .players()
        .filter(|player| player.status == PlayerStatus::Active)
        .map(|player| player.id)
        .filter(|&player| !session.cards_of(player).is_empty() && !session.has_paid(player))
        .collect();
    for player in payers {
        session.set_paid(player, true).unwrap();
    }
}

pub fn start_drawing(session: &mut Session) -> Money {
    pay_everyone(session);
    session.start_drawing().unwrap().value
}

pub fn holder_of(session: &Session, card: CardId) -> PlayerId {
    session
        .game_cards()
        .find(|played| played.id == card)
        .map(|played| played.holder)
        .unwrap()
}

pub fn is_on_paper(session: &Session, card: CardId) -> bool {
    session.is_on_paper(card).unwrap()
}

pub fn draw_until(
    session: &mut Session,
    random: &mut SeededRandom,
    done: impl Fn(&Session) -> bool,
) {
    while !done(session) {
        session.draw(random).unwrap();
    }
}

pub fn first_card_with(session: &Session, figure: Figure) -> Option<CardId> {
    session.game_cards().map(|played| played.id).find(|card| {
        let progress = session.card_progress(*card).unwrap();
        match figure {
            Figure::Line => progress.line == 100,
            Figure::Bingo => progress.bingo == 100,
        }
    })
}

pub fn mark_drawn_numbers(session: &mut Session, card: CardId) {
    if is_on_paper(session, card) {
        return;
    }
    let holder = holder_of(session, card);
    let drawn = session.drum().drawn();
    let numbers: Vec<BallNumber> = session
        .card(card)
        .unwrap()
        .numbers()
        .intersection(drawn)
        .iter()
        .collect();
    for number in numbers {
        session.mark(holder, card, number).unwrap();
    }
}

pub fn claim(session: &mut Session, card: CardId, figure: Figure) -> ClaimId {
    let outcome = if is_on_paper(session, card) {
        session.claim_as_host(card, figure)
    } else {
        let holder = holder_of(session, card);
        session.claim(holder, card, figure)
    };
    outcome.unwrap().value.id
}

pub fn win(session: &mut Session, random: &mut SeededRandom, figure: Figure) -> CardId {
    if figure == Figure::Bingo && session.is_figure_open(Figure::Line) {
        win(session, random, Figure::Line);
    }
    draw_until(session, random, |s| first_card_with(s, figure).is_some());
    let card = first_card_with(session, figure).unwrap();
    mark_drawn_numbers(session, card);
    let claim_id = claim(session, card, figure);
    session.pause().unwrap();
    session.resolve(figure, &[claim_id]).unwrap();
    if figure == Figure::Line {
        session.resume().unwrap();
    }
    card
}

pub fn paper_layout(random: &mut SeededRandom) -> CardLayout {
    let donor = new_session(
        1,
        &mut SeededRandom::new(random.next_below(1_000_000) as u64),
    );
    donor.card(donor.available_cards()[0]).unwrap().layout()
}
