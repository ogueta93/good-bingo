import type { CardView } from '../lib/protocol/CardView';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Event } from '../lib/protocol/Event';
import type { Figure } from '../lib/protocol/Figure';
import type { GameView } from '../lib/protocol/GameView';
import type { HostChange } from '../lib/protocol/HostChange';
import type { HeldCardView } from '../lib/protocol/HeldCardView';
import type { HostView } from '../lib/protocol/HostView';
import type { OwnCardView } from '../lib/protocol/OwnCardView';
import type { PlayerSummary } from '../lib/protocol/PlayerSummary';
import type { ProbabilitiesView } from '../lib/protocol/ProbabilitiesView';
import type { PublicView } from '../lib/protocol/PublicView';
import type { SessionView } from '../lib/protocol/SessionView';
import type { StatsView } from '../lib/protocol/StatsView';
import { assertNever } from './assert-never';

export type SessionNotice =
  | { readonly kind: 'hostChange'; readonly change: HostChange }
  | { readonly kind: 'gameStarted' }
  | { readonly kind: 'playerExpelled'; readonly nickname: string }
  | { readonly kind: 'extraPotChanged'; readonly amountCents: number }
  | { readonly kind: 'gameAborted'; readonly game: number }
  | { readonly kind: 'sessionClosed'; readonly gala: boolean };

export interface SessionState {
  readonly view: SessionView;
  readonly notice: SessionNotice | null;
}

export function fromSnapshot(view: SessionView): SessionState {
  return { view, notice: null };
}

export interface ProbabilitiesUpdate {
  readonly game: number;
  readonly afterBall: number;
  readonly probabilities: ProbabilitiesView;
}

export function applyProbabilities(state: SessionState, update: ProbabilitiesUpdate): SessionState {
  const game = state.view.public.game;
  const current =
    (game.phase === 'drawing' || game.phase === 'paused') &&
    update.game === game.number &&
    update.afterBall === game.drawn.length;
  return current ? { ...state, view: withPublic(state.view, { probabilities: update.probabilities }) } : state;
}

export function applyEvent(state: SessionState, event: Event): SessionState {
  if (event.type === 'changedByHost') {
    return { ...state, notice: { kind: 'hostChange', change: event.change } };
  }
  if (event.type === 'playerExpelled') {
    return { ...state, notice: { kind: 'playerExpelled', nickname: event.nickname } };
  }
  const view = projectEvent(state.view, event);
  if (event.type === 'extraPotChanged') return { view, notice: { kind: 'extraPotChanged', amountCents: event.amountCents } };
  if (event.type === 'gameAborted') return { view, notice: { kind: 'gameAborted', game: event.game } };
  if (event.type === 'sessionClosed') return { view, notice: { kind: 'sessionClosed', gala: event.gala !== null } };
  return event.type === 'drawingStarted' ? { view, notice: { kind: 'gameStarted' } } : { ...state, view };
}

function projectEvent(view: SessionView, event: Exclude<Event, { type: 'changedByHost' | 'playerExpelled' }>): SessionView {
  switch (event.type) {
    case 'playerJoined':
      return withPublic(view, {
        players: [...view.public.players.filter((p) => p.id !== event.player.id), event.player],
      });
    case 'playerConnection':
      return updatePlayer(view, event.player, { connected: event.connected });
    case 'configurationChanged':
      return withPublic(view, { config: event.config });
    case 'cardsAvailable':
      return view.public.game.phase === 'cardSelection'
        ? withPublic(view, { availableCards: addCards(view.public.availableCards, event.cards) })
        : view;
    case 'cardsUnavailable':
      return withPublic(view, {
        availableCards: view.public.availableCards.filter((card) => !event.cards.includes(card.id)),
      });
    case 'playerCardCount':
      return updatePlayer(view, event.player, { cards: event.cards });
    case 'ownCardAdded':
      return { ...view, ownCards: upsertById(view.ownCards, event.card) };
    case 'ownCardRemoved':
      return { ...view, ownCards: view.ownCards.filter((card) => card.id !== event.card) };
    case 'heldCardAdded':
      return withHost(view, (host) => ({ heldCards: upsertHeld(host.heldCards, event.held) }));
    case 'heldCardRemoved':
      return withHost(view, (host) => ({
        heldCards: host.heldCards.filter((held) => held.card.id !== event.card),
      }));
    case 'drawingStarted':
      return withGame(withPublic(view, { availableCards: [] }), {
        number: event.game,
        phase: 'drawing',
        extraPotCents: 0,
        prizePoolCents: event.prizePoolCents,
      });
    case 'ballDrawn':
      return withPublic(withGame(view, { drawn: [...view.public.game.drawn, event.number] }), {
        players: view.public.players.map((player) => {
          const update = event.progress.find((entry) => entry.player === player.id);
          return update ? { ...player, progress: update.progress } : player;
        }),
      });
    case 'gamePaused':
      return withGame(view, { phase: 'paused' });
    case 'gameResumed':
      return withGame(view, { phase: 'drawing' });
    case 'numberMarked':
      return updateMarks(view, event.card, (marks) => addNumber(marks, event.number));
    case 'numberUnmarked':
      return updateMarks(view, event.card, (marks) => marks.filter((n) => n !== event.number));
    case 'claimSubmitted':
      return withGame(view, { claims: [...view.public.game.claims, event.claim] });
    case 'claimRejected':
      return withGame(view, {
        claims: view.public.game.claims.map((claim) => (claim.id === event.claim.id ? event.claim : claim)),
      });
    case 'suggestedWinners':
      return withHost(view, () => suggestionsFor(event.figure, event.claims));
    case 'figureResolved':
      return withGame(resolveFigure(view, event.figure, event.claims), { winningCards: event.winningCards });
    case 'gameFinished':
      return withStats(withGame(withPublic(view, { probabilities: null }), { phase: 'finished', settlement: event.settlement }), event.stats);
    case 'gameAborted':
      return withGame(withPublic(view, { probabilities: null }), {
        phase: 'cardSelection',
        prizePoolCents: 0,
        drawn: [],
        lineOpen: true,
        bingoOpen: true,
        claims: [],
        settlement: null,
        winningCards: [],
      });
    case 'nextGameOpened':
      return withGame(withPublic(view, { probabilities: null }), {
        number: event.game,
        phase: 'cardSelection',
        prizePoolCents: 0,
        extraPotCents: view.public.game.settlement?.carryOverCents ?? 0,
        drawn: [],
        lineOpen: true,
        bingoOpen: true,
        claims: [],
        settlement: null,
        winningCards: [],
      });
    case 'sessionClosed':
      return withPublic(view, { closed: true, gala: event.gala });
    case 'autoDrawChanged':
      return withPublic(view, { autoDraw: event.autoDraw });
    case 'playerStageChanged':
      return withPublic(view, { playerStageVisible: event.visible });
    case 'hostCodeChanged':
      return withHost(view, () => ({ hostCode: event.hostCode }));
    case 'playerRenamed':
      return renamePlayer(view, event.player, event.nickname);
    case 'cardStyleChanged':
      return updatePlayer(view, event.player, { cardStyle: event.style });
    case 'playerRestingChanged':
      return updatePlayer(view, event.player, { resting: event.resting });
    case 'playerPaidChanged':
      return updatePlayer(view, event.player, { paid: event.paid });
    case 'playerLeft':
      return removePlayer(view, event.player);
    case 'linkCodeGenerated':
      return withHost(view, (host) => ({
        linkCodes: [...host.linkCodes.filter((link) => link.player !== event.link.player), event.link]
          .sort((a, b) => a.player - b.player),
      }));
    case 'playerLinked':
      return withHost(updatePlayer(view, event.player, { linked: true }), (host) => ({
        linkCodes: host.linkCodes.filter((link) => link.player !== event.player),
      }));
    case 'extraPotChanged':
      return withGame(view, { extraPotCents: event.amountCents });
    case 'gameCorrected':
      return withStats(withGame(view, { settlement: event.settlement, winningCards: event.winningCards }), event.stats);
    default:
      return assertNever(event);
  }
}

function withPublic(view: SessionView, changes: Partial<PublicView>): SessionView {
  return { ...view, public: { ...view.public, ...changes } };
}

function withGame(view: SessionView, changes: Partial<GameView>): SessionView {
  return withPublic(view, { game: { ...view.public.game, ...changes } });
}

function withStats(view: SessionView, stats: StatsView): SessionView {
  return withPublic(view, { stats });
}

function withHost(view: SessionView, change: (host: HostView) => Partial<HostView>): SessionView {
  return view.host === null ? view : { ...view, host: { ...view.host, ...change(view.host) } };
}

function updatePlayer(
  view: SessionView,
  id: number,
  changes: Partial<PlayerSummary>,
): SessionView {
  return withPublic(view, {
    players: view.public.players.map((player) =>
      player.id === id ? { ...player, ...changes } : player,
    ),
  });
}

function renamePlayer(view: SessionView, id: number, nickname: string): SessionView {
  const renamed = updatePlayer(view, id, { nickname });
  const stats = renamed.public.stats;
  return withStats(renamed, {
    ...stats,
    playerRanking: stats.playerRanking.map((entry) =>
      entry.player === id ? { ...entry, nickname } : entry,
    ),
  });
}

function removePlayer(view: SessionView, id: number): SessionView {
  const stats = view.public.stats;
  const removed = withPublic(view, {
    players: view.public.players.filter((player) => player.id !== id),
    stats: {
      ...stats,
      playerRanking: stats.playerRanking.map((entry) =>
        entry.player === id ? { ...entry, left: true } : entry,
      ),
    },
  });
  return withHost(removed, (host) => ({
    linkCodes: host.linkCodes.filter((link) => link.player !== id),
  }));
}

function resolveFigure(view: SessionView, figure: Figure, claims: ClaimView[]): SessionView {
  const closes =
    figure === 'line' ? { lineOpen: false } : { lineOpen: false, bingoOpen: false };
  const resolved = withGame(view, { ...closes, claims });
  return withHost(resolved, () =>
    figure === 'line' ? { suggestedLine: [] } : { suggestedLine: [], suggestedBingo: [] },
  );
}

function suggestionsFor(figure: Figure, claims: number[]): Partial<HostView> {
  return figure === 'line' ? { suggestedLine: claims } : { suggestedBingo: claims };
}

function updateMarks(
  view: SessionView,
  card: number,
  change: (marks: number[]) => number[],
): SessionView {
  const mark = (own: OwnCardView): OwnCardView =>
    own.id === card ? { ...own, marks: change(own.marks) } : own;
  const marked = { ...view, ownCards: view.ownCards.map(mark) };
  return withHost(marked, (host) => ({
    heldCards: host.heldCards.map((held) => ({ ...held, card: mark(held.card) })),
  }));
}

function addNumber(numbers: number[], number: number): number[] {
  return numbers.includes(number) ? numbers : [...numbers, number].sort((a, b) => a - b);
}

function addCards(cards: CardView[], added: CardView[]): CardView[] {
  const ids = new Set(added.map((card) => card.id));
  return [...cards.filter((card) => !ids.has(card.id)), ...added].sort((a, b) => a.id - b.id);
}

function upsertById<T extends { id: number }>(items: T[], item: T): T[] {
  return [...items.filter((existing) => existing.id !== item.id), item].sort((a, b) => a.id - b.id);
}

function upsertHeld(heldCards: HeldCardView[], held: HeldCardView): HeldCardView[] {
  return [...heldCards.filter((existing) => existing.card.id !== held.card.id), held].sort(
    (a, b) => a.player - b.player || a.card.id - b.card.id,
  );
}
