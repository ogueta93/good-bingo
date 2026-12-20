import type { CardStyle } from '../lib/protocol/CardStyle';
import type { CardView } from '../lib/protocol/CardView';
import type { ClaimStatus } from '../lib/protocol/ClaimStatus';
import type { ClaimView } from '../lib/protocol/ClaimView';
import type { Figure } from '../lib/protocol/Figure';
import type { SandboxPlayer, World } from './world';

const STYLES: readonly CardStyle[] = [
  'neonSign', 'marquee', 'slotMachine', 'arcade', 'deckOfCards', 'vipTicket',
  'synthwave', 'luckyTable', 'vipJewel', 'roulette', 'jukebox', 'cabaret',
];

export const NAMES = [
  'Ana Belén Ruiz',
  'Leo Martínez R',
  'Marta Gil Sanz',
  'Pablo Ortega M',
  'Lucía Romero P',
  'Jaime Prieto V',
  'Carmen Vidal S',
  'Hugo Navarro M',
  'Sara Domínguez',
  'Iván Rodríguez',
  'Nora Fernández',
  'Raúl Hernández',
  'Elena Moreno T',
  'Bruno Molina G',
  'Vera Gutiérrez',
  'Óscar Medina R',
  'Paco Herrera L',
  'Inés Castillo B',
  'Diego Serrano',
  'Alba Ortiz Cano',
  'Marcos Rubio F',
  'Celia Marín Gil',
  'Tomás Iglesias',
  'Rocío Santos D',
  'Adrián Lozano',
  'Julia Prieto R',
];

function random(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function columnRange(column: number): number[] {
  const from = column === 0 ? 1 : column * 10;
  const to = column === 8 ? 90 : column * 10 + 9;
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

function pick<T>(items: readonly T[], count: number, next: () => number): T[] {
  const pool = [...items];
  const chosen: T[] = [];
  while (chosen.length < count) chosen.push(pool.splice(Math.floor(next() * pool.length), 1)[0]!);
  return chosen;
}

export function card(id: number): CardView {
  const next = random(id * 7919);
  for (;;) {
    const rows = [0, 1, 2].map(() => new Set(pick([0, 1, 2, 3, 4, 5, 6, 7, 8], 5, next)));
    if (![0, 1, 2, 3, 4, 5, 6, 7, 8].every((column) => rows.some((row) => row.has(column)))) continue;
    const layout: (number | null)[][] = rows.map(() => Array<number | null>(9).fill(null));
    for (let column = 0; column < 9; column += 1) {
      const used = rows.map((row, index) => (row.has(column) ? index : -1)).filter((index) => index >= 0);
      const numbers = pick(columnRange(column), used.length, next).sort((a, b) => a - b);
      used.forEach((row, index) => (layout[row]![column] = numbers[index]!));
    }
    return { id, series: Math.ceil(id / 6), layout };
  }
}

export function players(count: number, cardsEach = 1): SandboxPlayer[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    nickname: NAMES[index % NAMES.length]!,
    cardStyle: STYLES[index % STYLES.length]!,
    cards: Array.from({ length: cardsEach }, (_, cardIndex) => card(index * cardsEach + cardIndex + 1)),
  }));
}

export function rowOf(target: CardView, row = 0): number[] {
  return target.layout[row]!.filter((number): number is number => number !== null);
}

export function numbersOf(target: CardView): number[] {
  return target.layout.flat().filter((number): number is number => number !== null);
}

export function withExtraBalls(drawn: readonly number[], extra: number, seed = 1): number[] {
  const next = random(seed);
  const rest = Array.from({ length: 90 }, (_, index) => index + 1).filter((number) => !drawn.includes(number));
  return [...pick(rest, extra, next), ...drawn];
}

export function claimsFor(world: World, figure: Figure, cards: readonly CardView[], status: ClaimStatus): ClaimView[] {
  return cards.map((target) => ({
    id: target.id + (figure === 'bingo' ? 1000 : 0),
    card: target.id,
    player: world.players.find((player) => player.cards.some((held) => held.id === target.id))!.id,
    figure,
    position: world.drawn.length,
    correct: status !== 'rejected',
    status,
    marks: figure === 'line' ? rowOf(target) : numbersOf(target),
  }));
}
