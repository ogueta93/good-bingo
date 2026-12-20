import type { Figure } from '../lib/protocol/Figure';

export interface CardPrize {
  readonly figure: Figure;
  readonly player: number;
  readonly card: number;
  readonly amountCents: number;
}

export interface PlayerPrize {
  readonly figure: Figure;
  readonly player: number;
  readonly cards: readonly number[];
  readonly amountCents: number;
}

export function prizesByPlayer(prizes: readonly CardPrize[]): PlayerPrize[] {
  const grouped = new Map<string, { figure: Figure; player: number; cards: number[]; amountCents: number }>();
  for (const prize of prizes) {
    const key = `${prize.figure}/${prize.player}`;
    const entry = grouped.get(key) ?? { figure: prize.figure, player: prize.player, cards: [], amountCents: 0 };
    entry.cards.push(prize.card);
    entry.amountCents += prize.amountCents;
    grouped.set(key, entry);
  }
  return [...grouped.values()];
}

/** Figures worth summarizing to save room, the one with most winners first; a single winner never gains anything. */
export function figuresToSummarize(prizes: readonly CardPrize[]): Figure[] {
  const winners = new Map<Figure, number>();
  for (const prize of prizesByPlayer(prizes)) winners.set(prize.figure, (winners.get(prize.figure) ?? 0) + 1);
  return [...winners.entries()]
    .filter(([, count]) => count > 1)
    .sort(([, a], [, b]) => b - a)
    .map(([figure]) => figure);
}
