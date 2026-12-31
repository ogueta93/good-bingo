use bingo_domain::{
    Award, AwardFigure, AwardKind as DomainAwardKind, CardId, CardOrigin as DomainOrigin,
    CardStats, CardStyle as DomainCardStyle, Claim, ClaimStatus as DomainClaimStatus,
    Currency as DomainCurrency, Figure as DomainFigure, FigureLeader, GameBalls,
    GamePhase as DomainPhase, Money, PlayerId, PlayerStats, Settlement,
};
use bingo_protocol::{
    AwardFigureView, AwardKind, AwardView, BestCardView, CardOrigin, CardStatsView, CardStyle,
    CardView, ClaimStatus, ClaimView, ConfigView, Currency, Figure, FigureLeaderView, GalaView,
    GameBallsView, GamePhase, GameView, HeldCardView, HostView, Layout, OwnCardView, PayoutView,
    PlayerProgressView, PlayerStatsView, PlayerSummary, PodiumPlaceView, ProgressView, PublicView,
    SessionView, SettlementView, StatsView, ViewRole,
};

use crate::access::{Role, TokenHash};
use crate::errors::AppError;
use crate::service::SessionService;

impl SessionService {
    pub fn view_for(&self, token: &TokenHash) -> Result<SessionView, AppError> {
        let role = self.role(token)?;
        let (view_role, me) = match role {
            Role::Display => (ViewRole::Display, None),
            Role::Host => (ViewRole::Host, None),
            Role::Player(player) => (ViewRole::Player, Some(player)),
        };
        Ok(SessionView {
            role: view_role,
            me: me.map(PlayerId::value),
            public: self.public_view(role),
            own_cards: me.map(|player| self.own_cards(player)).unwrap_or_default(),
            host: (role == Role::Host).then(|| self.host_view()),
        })
    }

    pub fn public_view(&self, role: Role) -> PublicView {
        PublicView {
            game_code: self.game_code.to_string(),
            closed: self.session.is_closed(),
            config: self.config_view(),
            game: self.game_view(role),
            auto_draw: self.auto_draw.view(),
            player_stage_visible: self.player_stage_visible,
            players: self
                .session
                .players()
                .map(|player| self.player_summary(player.id))
                .collect(),
            available_cards: if self.session.game_phase() == DomainPhase::CardSelection {
                self.session
                    .available_cards()
                    .into_iter()
                    .filter_map(|card| self.card_view(card))
                    .collect()
            } else {
                Vec::new()
            },
            probabilities: (role == Role::Display)
                .then(|| self.probabilities.clone())
                .flatten(),
            stats: self.stats_view(),
            gala: self.gala_view(),
        }
    }

    pub(crate) fn config_view(&self) -> ConfigView {
        let config = self.session.config();
        ConfigView {
            price_cents: cents(config.price()),
            line_percentage: config.distribution().line().value(),
            bingo_percentage: config.distribution().bingo().value(),
            currency: currency(config.currency()),
            rounding: config.rounding(),
        }
    }

    pub(crate) fn game_view(&self, role: Role) -> GameView {
        let view_claim = match role {
            Role::Host => judged_claim_view,
            Role::Display | Role::Player(_) => claim_view,
        };
        GameView {
            number: self.session.game_number().value(),
            phase: phase(self.session.game_phase()),
            prize_pool_cents: cents(self.session.prize_pool()),
            extra_pot_cents: cents(self.session.extra_pot()),
            drawn: self
                .session
                .drum()
                .history()
                .iter()
                .map(|number| number.value())
                .collect(),
            line_open: self.session.is_figure_open(DomainFigure::Line),
            bingo_open: self.session.is_figure_open(DomainFigure::Bingo),
            claims: self.session.claims().iter().map(view_claim).collect(),
            settlement: self.session.settlement().map(settlement_view),
            winning_cards: self.winning_cards(),
        }
    }

    pub(crate) fn winning_cards(&self) -> Vec<CardView> {
        let claimed = self
            .session
            .claims()
            .iter()
            .filter(|claim| claim.status == DomainClaimStatus::Won)
            .map(|claim| claim.card);
        let paid = self
            .session
            .settlement()
            .into_iter()
            .flat_map(|settlement| settlement.payouts.iter().map(|payout| payout.card));
        let mut seen = Vec::new();
        for card in claimed.chain(paid) {
            if !seen.contains(&card) {
                seen.push(card);
            }
        }
        seen.into_iter()
            .filter_map(|card| self.card_view(card))
            .collect()
    }

    pub(crate) fn player_summary(&self, player: PlayerId) -> PlayerSummary {
        let known = self.session.player(player);
        PlayerSummary {
            id: player.value(),
            nickname: known
                .map(|known| known.name.as_str().to_owned())
                .unwrap_or_default(),
            cards: self.session.cards_of(player).len() as u32,
            connected: self.is_player_connected(player),
            resting: known.is_some_and(|known| known.is_resting()),
            paid: self.session.has_paid(player),
            linked: self.is_linked(player),
            progress: self.progress_of(player),
            card_style: card_style(known.map(|known| known.card_style).unwrap_or_default()),
        }
    }

    pub(crate) fn progress_of(&self, player: PlayerId) -> ProgressView {
        let progress = self.session.player_progress(player);
        ProgressView {
            line: progress.line,
            bingo: progress.bingo,
        }
    }

    pub(crate) fn all_progress(&self) -> Vec<PlayerProgressView> {
        self.session
            .players()
            .map(|player| PlayerProgressView {
                player: player.id.value(),
                progress: self.progress_of(player.id),
            })
            .collect()
    }

    pub(crate) fn gala_view(&self) -> Option<GalaView> {
        let gala = self.session.gala()?;
        Some(GalaView {
            awards: gala
                .awards
                .iter()
                .map(|award| self.award_view(award))
                .collect(),
            podium: gala
                .podium
                .iter()
                .map(|place| PodiumPlaceView {
                    player: place.player.value(),
                    won_cents: cents(place.won),
                })
                .collect(),
        })
    }

    fn award_view(&self, award: &Award) -> AwardView {
        AwardView {
            kind: award_kind(award.kind),
            winners: award.winners.iter().map(|player| player.value()).collect(),
            figure: match award.figure {
                AwardFigure::Count(count) => AwardFigureView::Count { count },
                AwardFigure::Amount(amount) => AwardFigureView::Amount {
                    cents: cents(amount),
                },
                AwardFigure::Balls(balls) => AwardFigureView::Balls { balls },
                AwardFigure::TimesTenths(tenths) => AwardFigureView::Times { tenths },
            },
            card: award.card.and_then(|card| self.card_view(card)),
        }
    }

    pub(crate) fn card_view(&self, card: CardId) -> Option<CardView> {
        Some(CardView {
            id: card.value(),
            series: series_of(self.session.card_origin(card).ok()?),
            layout: layout_of(&self.session.card(card).ok()?.layout()),
        })
    }

    pub(crate) fn own_card_view(&self, card: CardId) -> Option<OwnCardView> {
        let origin = self.session.card_origin(card).ok()?;
        Some(OwnCardView {
            id: card.value(),
            origin: if origin.is_paper() {
                CardOrigin::Paper
            } else {
                CardOrigin::Pool
            },
            on_paper: self.session.is_on_paper(card).ok()?,
            series: series_of(origin),
            layout: layout_of(&self.session.card(card).ok()?.layout()),
            marks: self
                .session
                .marks_of(card)
                .iter()
                .map(|number| number.value())
                .collect(),
        })
    }

    pub(crate) fn held_card_view(&self, player: PlayerId, card: CardId) -> Option<HeldCardView> {
        Some(HeldCardView {
            player: player.value(),
            card: self.own_card_view(card)?,
        })
    }

    pub(crate) fn suggested(&self, figure: DomainFigure) -> Vec<u32> {
        self.session
            .suggested_winners(figure)
            .into_iter()
            .map(|claim| claim.value())
            .collect()
    }

    pub(crate) fn all_claims(&self) -> Vec<ClaimView> {
        self.session.claims().iter().map(claim_view).collect()
    }

    pub(crate) fn stats_view(&self) -> StatsView {
        let totals = self.session.totals();
        let ranking = self.session.player_ranking_by_amount();
        let highlights = self.session.game_highlights();
        let leaders = self.session.figure_leaders();
        StatsView {
            games_played: totals.games_played,
            total_pools_cents: cents(totals.total_pools),
            total_prizes_cents: cents(totals.total_prizes),
            host_share_cents: cents(totals.total_host_share),
            card_ranking: self
                .session
                .card_ranking_by_prizes()
                .iter()
                .map(card_stats_view)
                .collect(),
            player_ranking: ranking
                .iter()
                .map(|stats| self.player_stats_view(stats, &ranking))
                .collect(),
            biggest_pool_cents: cents(highlights.biggest_pool),
            average_pool_cents: cents(highlights.average_pool),
            fastest_game: highlights.fastest.map(game_balls_view),
            slowest_game: highlights.slowest.map(game_balls_view),
            average_line_balls_tenths: highlights.average_line_balls_tenths,
            average_bingo_balls_tenths: highlights.average_bingo_balls_tenths,
            number_draws: self.session.number_frequencies().to_vec(),
            line_leader: leaders.line.map(figure_leader_view),
            bingo_leader: leaders.bingo.map(figure_leader_view),
        }
    }

    fn own_cards(&self, player: PlayerId) -> Vec<OwnCardView> {
        self.session
            .cards_of(player)
            .into_iter()
            .filter_map(|card| self.own_card_view(card))
            .collect()
    }

    fn host_view(&self) -> HostView {
        HostView {
            host_code: self.host_code.as_str().to_owned(),
            held_cards: self
                .session
                .players()
                .flat_map(|player| {
                    self.session
                        .cards_of(player.id)
                        .into_iter()
                        .filter_map(|card| self.held_card_view(player.id, card))
                        .collect::<Vec<_>>()
                })
                .collect(),
            suggested_line: self.suggested(DomainFigure::Line),
            suggested_bingo: self.suggested(DomainFigure::Bingo),
            link_codes: self.link_code_views(),
        }
    }

    fn player_stats_view(&self, stats: &PlayerStats, everyone: &[PlayerStats]) -> PlayerStatsView {
        let known = self.session.player(stats.player);
        let highlights = self.session.player_highlights(stats, everyone);
        PlayerStatsView {
            player: stats.player.value(),
            nickname: known
                .map(|known| known.name.as_str().to_owned())
                .unwrap_or_default(),
            left: known.is_some_and(|known| !known.is_present()),
            games_played: stats.games_played,
            cards_played: stats.cards_played,
            total_spent_cents: cents(stats.total_spent),
            lines_won: stats.lines_won,
            bingos_won: stats.bingos_won,
            total_won_cents: cents(stats.total_won),
            net_balance_cents: i32::try_from(stats.net_balance().cents()).unwrap_or(i32::MIN),
            position: highlights.position,
            biggest_prize_cents: highlights.biggest_prize.map(cents),
            best_card: highlights.best_card.map(|(card, won)| BestCardView {
                card: card.value(),
                won_cents: cents(won),
            }),
        }
    }
}

fn game_balls_view(game: GameBalls) -> GameBallsView {
    GameBallsView {
        game: game.game.value(),
        balls: game.balls,
    }
}

fn figure_leader_view(leader: FigureLeader) -> FigureLeaderView {
    FigureLeaderView {
        player: leader.player.value(),
        count: leader.count,
    }
}

pub(crate) fn cents(money: Money) -> u32 {
    u32::try_from(money.cents()).unwrap_or(u32::MAX)
}

pub(crate) fn figure(figure: DomainFigure) -> Figure {
    match figure {
        DomainFigure::Line => Figure::Line,
        DomainFigure::Bingo => Figure::Bingo,
    }
}

pub(crate) fn card_style(style: DomainCardStyle) -> CardStyle {
    match style {
        DomainCardStyle::NeonSign => CardStyle::NeonSign,
        DomainCardStyle::Marquee => CardStyle::Marquee,
        DomainCardStyle::SlotMachine => CardStyle::SlotMachine,
        DomainCardStyle::Arcade => CardStyle::Arcade,
        DomainCardStyle::DeckOfCards => CardStyle::DeckOfCards,
        DomainCardStyle::VipTicket => CardStyle::VipTicket,
        DomainCardStyle::Synthwave => CardStyle::Synthwave,
        DomainCardStyle::LuckyTable => CardStyle::LuckyTable,
        DomainCardStyle::VipJewel => CardStyle::VipJewel,
        DomainCardStyle::Roulette => CardStyle::Roulette,
        DomainCardStyle::Jukebox => CardStyle::Jukebox,
        DomainCardStyle::Cabaret => CardStyle::Cabaret,
    }
}

pub(crate) fn currency(currency: DomainCurrency) -> Currency {
    match currency {
        DomainCurrency::Euro => Currency::Eur,
        DomainCurrency::Dollar => Currency::Usd,
        DomainCurrency::Pound => Currency::Gbp,
    }
}

pub(crate) fn domain_currency(currency: Currency) -> DomainCurrency {
    match currency {
        Currency::Eur => DomainCurrency::Euro,
        Currency::Usd => DomainCurrency::Dollar,
        Currency::Gbp => DomainCurrency::Pound,
    }
}

pub(crate) fn domain_card_style(style: CardStyle) -> DomainCardStyle {
    match style {
        CardStyle::NeonSign => DomainCardStyle::NeonSign,
        CardStyle::Marquee => DomainCardStyle::Marquee,
        CardStyle::SlotMachine => DomainCardStyle::SlotMachine,
        CardStyle::Arcade => DomainCardStyle::Arcade,
        CardStyle::DeckOfCards => DomainCardStyle::DeckOfCards,
        CardStyle::VipTicket => DomainCardStyle::VipTicket,
        CardStyle::Synthwave => DomainCardStyle::Synthwave,
        CardStyle::LuckyTable => DomainCardStyle::LuckyTable,
        CardStyle::VipJewel => DomainCardStyle::VipJewel,
        CardStyle::Roulette => DomainCardStyle::Roulette,
        CardStyle::Jukebox => DomainCardStyle::Jukebox,
        CardStyle::Cabaret => DomainCardStyle::Cabaret,
    }
}

pub(crate) fn domain_figure(figure: Figure) -> DomainFigure {
    match figure {
        Figure::Line => DomainFigure::Line,
        Figure::Bingo => DomainFigure::Bingo,
    }
}

/// The claim as host controllers see it, with its verdict from the start.
pub(crate) fn judged_claim_view(claim: &Claim) -> ClaimView {
    ClaimView {
        correct: Some(claim.correct),
        ..claim_view(claim)
    }
}

pub(crate) fn claim_view(claim: &Claim) -> ClaimView {
    ClaimView {
        id: claim.id.value(),
        card: claim.card.value(),
        player: claim.player.value(),
        figure: figure(claim.figure),
        position: claim.position.value(),
        correct: (claim.status != DomainClaimStatus::Pending).then_some(claim.correct),
        status: match claim.status {
            DomainClaimStatus::Pending => ClaimStatus::Pending,
            DomainClaimStatus::Rejected => ClaimStatus::Rejected,
            DomainClaimStatus::Won => ClaimStatus::Won,
            DomainClaimStatus::Discarded => ClaimStatus::Discarded,
        },
        marks: claim.marks.iter().map(|number| number.value()).collect(),
    }
}

pub(crate) fn settlement_view(settlement: &Settlement) -> SettlementView {
    SettlementView {
        pool_cents: cents(settlement.pool),
        payouts: settlement
            .payouts
            .iter()
            .map(|payout| PayoutView {
                card: payout.card.value(),
                player: payout.player.value(),
                figure: figure(payout.figure),
                amount_cents: cents(payout.amount),
            })
            .collect(),
        host_share_cents: cents(settlement.host_share),
        carry_over_cents: cents(settlement.carry_over),
    }
}

fn phase(phase: DomainPhase) -> GamePhase {
    match phase {
        DomainPhase::CardSelection => GamePhase::CardSelection,
        DomainPhase::Drawing => GamePhase::Drawing,
        DomainPhase::Paused => GamePhase::Paused,
        DomainPhase::Finished => GamePhase::Finished,
    }
}

fn series_of(origin: DomainOrigin) -> Option<u32> {
    match origin {
        DomainOrigin::Pool { series } => Some(series.value()),
        DomainOrigin::Paper => None,
    }
}

fn layout_of(layout: &bingo_domain::CardLayout) -> Layout {
    layout.iter().map(|row| row.to_vec()).collect()
}

fn card_stats_view(stats: &CardStats) -> CardStatsView {
    CardStatsView {
        card: stats.card.value(),
        games_played: stats.games_played,
        lines_won: stats.lines_won,
        bingos_won: stats.bingos_won,
        total_won_cents: cents(stats.total_won),
    }
}

fn award_kind(kind: DomainAwardKind) -> AwardKind {
    match kind {
        DomainAwardKind::PencilSharpener => AwardKind::PencilSharpener,
        DomainAwardKind::CardRoyalty => AwardKind::CardRoyalty,
        DomainAwardKind::Patron => AwardKind::Patron,
        DomainAwardKind::Charity => AwardKind::Charity,
        DomainAwardKind::Octopus => AwardKind::Octopus,
        DomainAwardKind::Sniper => AwardKind::Sniper,
        DomainAwardKind::LoyalJinx => AwardKind::LoyalJinx,
        DomainAwardKind::Speedy => AwardKind::Speedy,
        DomainAwardKind::Patience => AwardKind::Patience,
        DomainAwardKind::OfficialJinx => AwardKind::OfficialJinx,
        DomainAwardKind::HotStreak => AwardKind::HotStreak,
        DomainAwardKind::SharingIsCaring => AwardKind::SharingIsCaring,
        DomainAwardKind::Gambler => AwardKind::Gambler,
        DomainAwardKind::Scrooge => AwardKind::Scrooge,
        DomainAwardKind::PotHunter => AwardKind::PotHunter,
        DomainAwardKind::CursedCard => AwardKind::CursedCard,
        DomainAwardKind::Pinocchio => AwardKind::Pinocchio,
        DomainAwardKind::Myopic => AwardKind::Myopic,
        DomainAwardKind::Siesta => AwardKind::Siesta,
        DomainAwardKind::Indecisive => AwardKind::Indecisive,
        DomainAwardKind::CoffeeBreak => AwardKind::CoffeeBreak,
        DomainAwardKind::NervousFinger => AwardKind::NervousFinger,
    }
}
