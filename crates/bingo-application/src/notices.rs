use bingo_domain::{CardId, CardState, Figure as DomainFigure, PlayerId, SessionEvent};
use std::collections::BTreeMap;

use bingo_protocol::{Event, HostChange};

use crate::access::Role;
use crate::service::SessionService;
use crate::views::{card_style, claim_view, figure, judged_claim_view, settlement_view};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Audience {
    All,
    Hosts,
    Guests,
    Player(PlayerId),
}

impl Audience {
    pub fn includes(self, role: Role) -> bool {
        match (self, role) {
            (Audience::All, _) => true,
            (Audience::Hosts, Role::Host) => true,
            (Audience::Guests, role) => role != Role::Host,
            (Audience::Player(expected), Role::Player(player)) => expected == player,
            _ => false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Notice {
    pub audience: Audience,
    pub event: Event,
}

impl Notice {
    pub(crate) fn all(event: Event) -> Self {
        Self {
            audience: Audience::All,
            event,
        }
    }

    pub(crate) fn hosts(event: Event) -> Self {
        Self {
            audience: Audience::Hosts,
            event,
        }
    }

    pub(crate) fn guests(event: Event) -> Self {
        Self {
            audience: Audience::Guests,
            event,
        }
    }

    pub(crate) fn player(player: PlayerId, event: Event) -> Self {
        Self {
            audience: Audience::Player(player),
            event,
        }
    }
}

impl SessionService {
    pub(crate) fn host_change_notices(&self, events: &[SessionEvent]) -> Vec<Notice> {
        let mut notices = Vec::new();
        let mut added: BTreeMap<PlayerId, Vec<u32>> = BTreeMap::new();
        let mut released: BTreeMap<PlayerId, Vec<u32>> = BTreeMap::new();
        for event in events {
            match event {
                SessionEvent::PlayerRenamed { player } => notices.push((
                    *player,
                    HostChange::Renamed {
                        nickname: self.player_summary(*player).nickname,
                    },
                )),
                SessionEvent::PlayerRestingChanged { player, resting } => {
                    notices.push((*player, HostChange::Resting { resting: *resting }));
                }
                SessionEvent::PlayerPaidChanged { player, paid } => {
                    notices.push((*player, HostChange::Paid { paid: *paid }));
                }
                SessionEvent::CardReserved { player, card }
                | SessionEvent::PhysicalCardRegistered { player, card } => {
                    added.entry(*player).or_default().push(card.value());
                }
                SessionEvent::CardReleased { player, card } => {
                    released.entry(*player).or_default().push(card.value());
                }
                _ => {}
            }
        }
        notices.extend(
            added
                .into_iter()
                .map(|(player, cards)| (player, HostChange::CardsAdded { cards })),
        );
        notices.extend(
            released
                .into_iter()
                .map(|(player, cards)| (player, HostChange::CardsReleased { cards })),
        );
        notices
            .into_iter()
            .map(|(player, change)| Notice::player(player, Event::ChangedByHost { change }))
            .collect()
    }

    pub(crate) fn notices_for(&self, events: &[SessionEvent]) -> Vec<Notice> {
        events
            .iter()
            .flat_map(|event| self.notices_for_event(event))
            .collect()
    }

    fn notices_for_event(&self, event: &SessionEvent) -> Vec<Notice> {
        match event {
            SessionEvent::SessionCreated => Vec::new(),
            SessionEvent::PlayerJoined { player } => vec![Notice::all(Event::PlayerJoined {
                player: self.player_summary(*player),
            })],
            SessionEvent::ConfigurationChanged => vec![Notice::all(Event::ConfigurationChanged {
                config: self.config_view(),
            })],
            SessionEvent::ExtraPotChanged { amount } => vec![Notice::all(Event::ExtraPotChanged {
                amount_cents: crate::views::cents(*amount),
            })],
            SessionEvent::SeriesAdded { cards } => vec![Notice::all(Event::CardsAvailable {
                cards: cards
                    .iter()
                    .filter_map(|card| self.card_view(*card))
                    .collect(),
            })],
            SessionEvent::CardReserved { player, card } => {
                let mut notices = vec![Notice::all(Event::CardsUnavailable {
                    cards: vec![card.value()],
                })];
                notices.extend(self.card_gained(*player, *card));
                notices
            }
            SessionEvent::PhysicalCardRegistered { player, card } => {
                self.card_gained(*player, *card)
            }
            SessionEvent::CardReleased { player, card } => self.card_lost(*player, *card),
            SessionEvent::DrawingStarted { game, pool } => {
                vec![Notice::all(Event::DrawingStarted {
                    game: game.value(),
                    prize_pool_cents: crate::views::cents(*pool),
                })]
            }
            SessionEvent::BallDrawn { ball } => vec![Notice::all(Event::BallDrawn {
                number: ball.number.value(),
                position: ball.position.value(),
                progress: self.all_progress(),
            })],
            SessionEvent::GamePaused => {
                let mut notices = vec![Notice::all(Event::GamePaused)];
                notices.extend(self.suggestion_notice(DomainFigure::Line));
                notices.extend(self.suggestion_notice(DomainFigure::Bingo));
                notices
            }
            SessionEvent::GameResumed => vec![Notice::all(Event::GameResumed)],
            SessionEvent::NumberMarked { card, number } => self.private_to_holder(
                *card,
                Event::NumberMarked {
                    card: card.value(),
                    number: number.value(),
                },
            ),
            SessionEvent::NumberUnmarked { card, number } => self.private_to_holder(
                *card,
                Event::NumberUnmarked {
                    card: card.value(),
                    number: number.value(),
                },
            ),
            SessionEvent::ClaimSubmitted { claim } => {
                let mut notices = vec![
                    Notice::hosts(Event::ClaimSubmitted {
                        claim: judged_claim_view(claim),
                    }),
                    Notice::guests(Event::ClaimSubmitted {
                        claim: claim_view(claim),
                    }),
                ];
                notices.extend(self.suggestion_notice(claim.figure));
                notices
            }
            SessionEvent::ClaimRejected { claim } => {
                let mut notices = vec![Notice::all(Event::ClaimRejected {
                    claim: claim_view(claim),
                })];
                notices.extend(self.suggestion_notice(claim.figure));
                notices
            }
            SessionEvent::FigureResolved {
                figure: resolved, ..
            } => {
                vec![Notice::all(Event::FigureResolved {
                    figure: figure(*resolved),
                    claims: self.all_claims(),
                    winning_cards: self.winning_cards(),
                })]
            }
            SessionEvent::GameFinished { settlement, .. } => {
                vec![Notice::all(Event::GameFinished {
                    settlement: settlement_view(settlement),
                    stats: self.stats_view(),
                })]
            }
            SessionEvent::GameAborted { game } => {
                vec![Notice::all(Event::GameAborted { game: game.value() })]
            }
            SessionEvent::NextGameOpened { game } => {
                vec![Notice::all(Event::NextGameOpened { game: game.value() })]
            }
            SessionEvent::SessionClosed => vec![Notice::all(Event::SessionClosed {
                gala: self.gala_view(),
            })],
            SessionEvent::PlayerRenamed { player } => vec![Notice::all(Event::PlayerRenamed {
                player: player.value(),
                nickname: self.player_summary(*player).nickname,
            })],
            SessionEvent::CardStyleChanged { player, style } => {
                vec![Notice::all(Event::CardStyleChanged {
                    player: player.value(),
                    style: card_style(*style),
                })]
            }
            SessionEvent::PlayerRestingChanged { player, resting } => {
                vec![Notice::all(Event::PlayerRestingChanged {
                    player: player.value(),
                    resting: *resting,
                })]
            }
            SessionEvent::PlayerPaidChanged { player, paid } => {
                vec![Notice::all(Event::PlayerPaidChanged {
                    player: player.value(),
                    paid: *paid,
                })]
            }
            SessionEvent::PlayerLeft { player } => vec![Notice::all(Event::PlayerLeft {
                player: player.value(),
            })],
            SessionEvent::GameCorrected { settlement, .. } => {
                vec![Notice::all(Event::GameCorrected {
                    settlement: settlement_view(settlement),
                    stats: self.stats_view(),
                    winning_cards: self.winning_cards(),
                })]
            }
        }
    }

    fn card_gained(&self, player: PlayerId, card: CardId) -> Vec<Notice> {
        let mut notices = vec![self.card_count_notice(player)];
        if let Some(own) = self.own_card_view(card) {
            notices.push(Notice::player(player, Event::OwnCardAdded { card: own }));
        }
        if let Some(held) = self.held_card_view(player, card) {
            notices.push(Notice::hosts(Event::HeldCardAdded { held }));
        }
        notices
    }

    fn card_lost(&self, player: PlayerId, card: CardId) -> Vec<Notice> {
        let mut notices = vec![
            self.card_count_notice(player),
            Notice::player(player, Event::OwnCardRemoved { card: card.value() }),
            Notice::hosts(Event::HeldCardRemoved { card: card.value() }),
        ];
        if self.session.card_state(card) == Ok(CardState::Available) {
            notices.extend(
                self.card_view(card)
                    .map(|view| Notice::all(Event::CardsAvailable { cards: vec![view] })),
            );
        }
        notices
    }

    fn card_count_notice(&self, player: PlayerId) -> Notice {
        Notice::all(Event::PlayerCardCount {
            player: player.value(),
            cards: self.session.cards_of(player).len() as u32,
        })
    }

    fn private_to_holder(&self, card: CardId, event: Event) -> Vec<Notice> {
        let mut notices = vec![Notice::hosts(event.clone())];
        if let Ok(CardState::Held(holder)) = self.session.card_state(card) {
            notices.push(Notice::player(holder, event));
        }
        notices
    }

    fn suggestion_notice(&self, suggested: DomainFigure) -> Option<Notice> {
        self.session.is_figure_open(suggested).then(|| {
            Notice::hosts(Event::SuggestedWinners {
                figure: figure(suggested),
                claims: self.suggested(suggested),
            })
        })
    }
}
