import { draftPaperCard, type Layout, type TypedRows } from '../../src/domain/paper-card';
import type { GameView } from '../../src/lib/protocol/GameView';
import type { HeldCardView } from '../../src/lib/protocol/HeldCardView';
import type { HostView } from '../../src/lib/protocol/HostView';
import type { PlayerSummary } from '../../src/lib/protocol/PlayerSummary';
import type { PublicView } from '../../src/lib/protocol/PublicView';
import type { SessionView } from '../../src/lib/protocol/SessionView';

export const PAPER_ROWS: TypedRows = [
  [3, 25, 41, 60, 88],
  [7, 12, 33, 54, 72],
  [19, 28, 47, 66, 90],
];

export const DIGITAL_ROWS: TypedRows = [
  [1, 14, 22, 50, 81],
  [5, 16, 37, 63, 85],
  [9, 29, 48, 76, 89],
];

export function layoutOf(rows: TypedRows): Layout {
  return draftPaperCard(rows).layout;
}

export function player(id: number, nickname: string, overrides: Partial<PlayerSummary> = {}): PlayerSummary {
  return {
    id,
    nickname,
    cards: 1,
    connected: true,
    resting: false,
    paid: false,
    linked: true,
    progress: { line: 0, bingo: 0 },
    cardStyle: 'neonSign',
    ...overrides,
  };
}

export function held(playerId: number, id: number, rows: TypedRows, onPaper: boolean): HeldCardView {
  return {
    player: playerId,
    card: {
      id,
      origin: onPaper ? 'paper' : 'pool',
      onPaper,
      series: onPaper ? null : 1,
      layout: layoutOf(rows),
      marks: [],
    },
  };
}

export const DIEGO = player(1, 'Diego');
export const CARMEN = player(2, 'Carmen', { connected: false, linked: false });

interface ViewChanges {
  readonly game?: Partial<GameView>;
  readonly public?: Partial<PublicView>;
  readonly host?: Partial<HostView>;
}

export function hostView(changes: ViewChanges = {}): SessionView {
  return {
    role: 'host',
    me: null,
    ownCards: [],
    public: {
      gameCode: 'ABC123',
      closed: false,
      config: { priceCents: 100, linePercentage: 20, bingoPercentage: 70, currency: 'eur', rounding: false },
      autoDraw: { intervalSeconds: null, nextDrawAt: null },
      players: [DIEGO, CARMEN],
      availableCards: [],
      probabilities: null,
      stats: {
        gamesPlayed: 0,
        totalPoolsCents: 0,
        totalPrizesCents: 0,
        hostShareCents: 0,
        cardRanking: [],
        playerRanking: [],
      },
      ...changes.public,
      game: {
        number: 1,
        phase: 'cardSelection',
        prizePoolCents: 200,
        extraPotCents: 0,
        drawn: [],
        lineOpen: true,
        bingoOpen: true,
        claims: [],
        settlement: null,
        winningCards: [],
        ...changes.game,
      },
    },
    host: {
      hostCode: 'HOSTCODE',
      heldCards: [held(1, 11, DIGITAL_ROWS, false), held(2, 61, PAPER_ROWS, true)],
      suggestedLine: [],
      suggestedBingo: [],
      linkCodes: [],
      ...changes.host,
    },
  };
}
