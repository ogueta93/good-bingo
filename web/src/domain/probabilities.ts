import type { GameView } from '../lib/protocol/GameView';

export interface ProbabilitiesStamp {
  readonly game: number;
  readonly afterBall: number;
}

export function stampOf(game: GameView): ProbabilitiesStamp {
  return { game: game.number, afterBall: game.drawn.length };
}

export function isInPlay(game: GameView): boolean {
  return game.phase === 'drawing' || game.phase === 'paused';
}

export function acceptsProbabilities(
  game: GameView,
  latest: ProbabilitiesStamp | null,
  incoming: ProbabilitiesStamp,
): boolean {
  return (
    isInPlay(game) &&
    incoming.game === game.number &&
    (latest === null || latest.game !== incoming.game || incoming.afterBall >= latest.afterBall)
  );
}
