import type { AwardView } from '../lib/protocol/AwardView';
import type { GalaView } from '../lib/protocol/GalaView';
import type { SandboxPlayer } from './world';

/** A gala showing every kind of award figure: shared awards, a crowd of winners, a card, amounts, a ratio and balls. */
export function madeUpGala(table: readonly SandboxPlayer[], awards = 8, places = 3): GalaView {
  const id = (index: number) => table[index % table.length]!.id;
  const all: AwardView[] = [
    { kind: 'pencilSharpener', winners: [id(0)], figure: { type: 'count', count: 4 }, card: null },
    { kind: 'pinocchio', winners: [id(1), id(2)], figure: { type: 'count', count: 2 }, card: null },
    { kind: 'charity', winners: [id(3)], figure: { type: 'amount', cents: 1250 }, card: null },
    { kind: 'cursedCard', winners: [id(4)], figure: { type: 'count', count: 5 }, card: table[4 % table.length]!.cards[0] ?? null },
    { kind: 'coffeeBreak', winners: [id(0), id(1), id(2), id(3), id(4)], figure: { type: 'count', count: 1 }, card: null },
    { kind: 'sniper', winners: [id(5)], figure: { type: 'times', tenths: 35 }, card: null },
    { kind: 'speedy', winners: [id(2)], figure: { type: 'balls', balls: 31 }, card: null },
    { kind: 'siesta', winners: [id(1)], figure: { type: 'count', count: 3 }, card: null },
  ];
  return {
    awards: all.slice(0, awards),
    podium: [4200, 2600, 900].slice(0, places).map((wonCents, place) => ({ player: id(place), wonCents })),
  };
}

/** Every award of the catalogue once, beyond the eight a real gala draws, to review them all. */
export function everyAwardGala(table: readonly SandboxPlayer[]): GalaView {
  const id = (index: number) => table[index % table.length]!.id;
  const count = (count: number) => ({ type: 'count' as const, count });
  const amount = (cents: number) => ({ type: 'amount' as const, cents });
  const balls = (balls: number) => ({ type: 'balls' as const, balls });
  const award = (kind: AwardView['kind'], figure: AwardView['figure'], winners = [id(0)]): AwardView => ({ kind, winners, figure, card: null });
  return {
    awards: [
      award('pencilSharpener', count(4), [id(0)]),
      award('cardRoyalty', count(2), [id(1)]),
      award('patron', amount(2400), [id(2)]),
      award('charity', amount(1250), [id(3)]),
      award('octopus', count(6), [id(4)]),
      award('sniper', { type: 'times', tenths: 35 }, [id(5)]),
      award('loyalJinx', count(7), [id(1), id(3)]),
      award('speedy', balls(31), [id(2)]),
      award('patience', balls(78), [id(0)]),
      award('officialJinx', count(5), [id(4)]),
      award('hotStreak', count(3), [id(5)]),
      award('sharingIsCaring', count(2), [id(0), id(2)]),
      award('gambler', count(24), [id(4)]),
      award('scrooge', count(7), [id(3)]),
      award('potHunter', amount(1800), [id(1)]),
      { kind: 'cursedCard', winners: [id(2)], figure: count(5), card: table[2 % table.length]!.cards[0] ?? null },
      award('pinocchio', count(3), [id(5)]),
      award('myopic', count(6), [id(0)]),
      award('siesta', count(2), [id(1)]),
      award('indecisive', count(4), [id(3)]),
      award('coffeeBreak', count(2), [id(0), id(1), id(2), id(3), id(4)]),
      award('nervousFinger', count(11), [id(5)]),
    ],
    podium: [4200, 2600, 900].map((wonCents, place) => ({ player: id(place), wonCents })),
  };
}
