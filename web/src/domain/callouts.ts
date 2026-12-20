import type { Figure } from '../lib/protocol/Figure';
import type { SessionView } from '../lib/protocol/SessionView';
import { pendingClaimants, winningCardsByFigure } from './display';
import { nicknameOf } from './nickname';

export type Callout =
  | { readonly kind: 'ball'; readonly number: number }
  | { readonly kind: 'claim'; readonly nickname: string; readonly figure: Figure }
  | { readonly kind: 'rejected'; readonly nickname: string; readonly figure: Figure }
  | { readonly kind: 'won'; readonly figure: Figure; readonly nicknames: readonly string[] };

export function callouts(previous: SessionView | null, next: SessionView): Callout[] {
  if (!previous || previous.public.game.number !== next.public.game.number) {
    return [];
  }
  return [
    ...newBalls(previous, next),
    ...newClaims(previous, next),
    ...newWins(previous, next),
    ...newRejections(previous, next),
  ];
}

function newBalls(previous: SessionView, next: SessionView): Callout[] {
  const before = previous.public.game.drawn.length;
  return next.public.game.drawn.slice(before).map((number) => ({ kind: 'ball', number }));
}

function newClaims(previous: SessionView, next: SessionView): Callout[] {
  const known = new Set(previous.public.game.claims.map((claim) => claim.id));
  return pendingClaimants(next)
    .filter(({ claim }) => !known.has(claim.id))
    .map(({ claim, nickname }) => ({ kind: 'claim', nickname, figure: claim.figure }));
}

function newRejections(previous: SessionView, next: SessionView): Callout[] {
  const waiting = new Set(
    previous.public.game.claims.filter((claim) => claim.status === 'pending').map((claim) => claim.id),
  );
  return next.public.game.claims
    .filter((claim) => claim.status === 'rejected' && waiting.has(claim.id))
    .map((claim) => ({ kind: 'rejected', nickname: nicknameOf(next, claim.player), figure: claim.figure }));
}

function newWins(previous: SessionView, next: SessionView): Callout[] {
  const resolvedBefore = new Set(winningCardsByFigure(previous).map((entry) => entry.figure));
  return winningCardsByFigure(next)
    .filter((entry) => !resolvedBefore.has(entry.figure))
    .map((entry) => ({
      kind: 'won',
      figure: entry.figure,
      nicknames: [...new Set(entry.cards.map((winner) => winner.nickname))],
    }));
}

export type RejectedCallout = Extract<Callout, { kind: 'rejected' }>;

export interface RejectionRound {
  readonly others: readonly Callout[];
  readonly held: readonly RejectedCallout[];
  readonly released: readonly RejectedCallout[];
}

export function holdRejections(fresh: readonly Callout[], held: readonly RejectedCallout[], waiting: boolean): RejectionRound {
  const others = fresh.filter((callout) => callout.kind !== 'rejected');
  if (others.some((callout) => callout.kind === 'won')) {
    return { others, held: [], released: [] };
  }
  const pending = [...held, ...fresh.filter((callout): callout is RejectedCallout => callout.kind === 'rejected')];
  return waiting ? { others, held: pending, released: [] } : { others, held: [], released: pending };
}
