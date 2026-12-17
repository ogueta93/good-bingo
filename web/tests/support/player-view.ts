import type { TypedRows } from '../../src/domain/paper-card';
import type { CardView } from '../../src/lib/protocol/CardView';
import type { GameView } from '../../src/lib/protocol/GameView';
import type { OwnCardView } from '../../src/lib/protocol/OwnCardView';
import type { PublicView } from '../../src/lib/protocol/PublicView';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { CARMEN, hostView, layoutOf, player } from './host-view';

export const ANA = player(3, 'Ana', { cards: 2 });

export const CARD_A_ROWS: TypedRows = [
  [2, 13, 23, 45, 71],
  [6, 18, 34, 58, 80],
  [8, 27, 49, 64, 87],
];

export const CARD_B_ROWS: TypedRows = [
  [4, 23, 36, 52, 77],
  [11, 29, 40, 66, 83],
  [15, 31, 55, 69, 90],
];

export function ownCard(id: number, rows: TypedRows, overrides: Partial<OwnCardView> = {}): OwnCardView {
  return { id, origin: 'pool', onPaper: false, series: 1, layout: layoutOf(rows), marks: [], ...overrides };
}

export function freeCard(id: number, rows: TypedRows, series: number | null = 1): CardView {
  return { id, series, layout: layoutOf(rows) };
}

interface PlayerViewChanges {
  readonly game?: Partial<GameView>;
  readonly public?: Partial<PublicView>;
  readonly ownCards?: OwnCardView[];
  readonly me?: number | null;
}

export function playerView(changes: PlayerViewChanges = {}): SessionView {
  const base = hostView({ game: changes.game, public: { players: [ANA, CARMEN], ...changes.public } });
  return {
    ...base,
    role: 'player',
    me: changes.me === undefined ? ANA.id : changes.me,
    host: null,
    ownCards: changes.ownCards ?? [ownCard(21, CARD_A_ROWS), ownCard(22, CARD_B_ROWS)],
  };
}
