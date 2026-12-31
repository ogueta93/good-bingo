import type { CardView } from '../lib/protocol/CardView';
import type { Event } from '../lib/protocol/Event';
import type { HostChange } from '../lib/protocol/HostChange';
import type { ViewRole } from '../lib/protocol/ViewRole';
import type { Figure } from '../lib/protocol/Figure';
import type { GalaView } from '../lib/protocol/GalaView';
import { claimsFor, numbersOf, players, rowOf, withExtraBalls } from './builders';
import { SPECIAL_SCENES } from '../domain/special-numbers';
import { BASE_WORLD, type SandboxPlayer, type World } from './world';
import { everyAwardGala, madeUpGala } from './gala';
import { madeUpStats } from './stats';
import type { SandboxScanner, ScannerStart, ScriptedReader } from './scanner';

export interface SandboxStep {
  readonly afterMs: number;
  readonly world: World;
  readonly events?: readonly Event[];
}

export interface Scenario {
  readonly role: ViewRole;
  readonly steps: readonly SandboxStep[];
  readonly scanner?: SandboxScanner;
}

function scanning(start: ScannerStart, reader: ScriptedReader): () => Scenario {
  return () => ({
    role: 'host',
    steps: [{ afterMs: 0, world: { ...BASE_WORLD, phase: 'cardSelection', players: players(4, 1) } }],
    scanner: { start, reader },
  });
}

/** Winning cards of each winning player, in table order: `[3, 1]` means the first player wins with three cards, the second with one. */
type WinningCards = readonly number[];

function each(count: number, cards = 1): WinningCards {
  return Array.from({ length: count }, () => cards);
}

function winningCards(table: ReturnType<typeof players>, perPlayer: WinningCards): CardView[] {
  return perPlayer.flatMap((cards, index) => table[index]!.cards.slice(0, cards));
}

function lineGame(perPlayer: WinningCards): { playing: World; winners: CardView[] } {
  const table = players(Math.max(perPlayer.length, 6), Math.max(...perPlayer));
  const winners = winningCards(table, perPlayer);
  const drawn = withExtraBalls([...new Set(winners.flatMap((target) => rowOf(target)))], 6);
  return { playing: { ...BASE_WORLD, players: table, drawn }, winners };
}

function unclaimedLine(): Scenario {
  const { playing, winners } = lineGame([1, 1]);
  const paid = { ...playing, players: playing.players.map((player) => ({ ...player, paid: true })) };
  return { role: 'host', steps: [{ afterMs: 0, world: { ...paid, claims: claimsFor(paid, 'line', winners.slice(0, 1), 'pending') } }] };
}

function unclaimedOnly(): Scenario {
  const { playing } = lineGame([1]);
  return { role: 'host', steps: [{ afterMs: 0, world: { ...playing, players: playing.players.map((player) => ({ ...player, paid: true })) } }] };
}

function lineClaims(perPlayer: WinningCards): Scenario {
  const { playing, winners } = lineGame(perPlayer);
  return { role: 'display', steps: [{ afterMs: 0, world: { ...playing, claims: claimsFor(playing, 'line', winners, 'pending') } }] };
}

function lineClaimsOneBySecond(perPlayer: WinningCards): Scenario {
  const { playing, winners } = lineGame(perPlayer);
  return {
    role: 'display',
    steps: winners.map((_, index) => ({
      afterMs: index * 1000,
      world: { ...playing, claims: claimsFor(playing, 'line', winners, 'pending').slice(0, index + 1) },
    })),
  };
}

function lineWinners(perPlayer: WinningCards): Scenario {
  const { playing, winners } = lineGame(perPlayer);
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: playing },
      { afterMs: 1000, world: { ...playing, lineOpen: false, claims: claimsFor(playing, 'line', winners, 'won') } },
    ],
  };
}

function bingoGame(perPlayer: WinningCards): { playing: World; winners: CardView[]; line: World['claims'] } {
  const table = players(Math.max(perPlayer.length + 1, 6), Math.max(...perPlayer));
  const winners = winningCards(table, perPlayer);
  const lineCard = table[perPlayer.length]!.cards[0]!;
  const drawn = withExtraBalls([...new Set([...rowOf(lineCard), ...winners.flatMap(numbersOf)])], 4);
  const playing: World = { ...BASE_WORLD, players: table, drawn, lineOpen: false };
  return { playing, winners, line: claimsFor(playing, 'line', [lineCard], 'won') };
}

function bingoWinners(perPlayer: WinningCards): Scenario {
  const { playing, winners, line } = bingoGame(perPlayer);
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: { ...playing, claims: [...line, ...claimsFor(playing, 'bingo', winners, 'pending')] } },
      {
        afterMs: 3000,
        world: { ...playing, phase: 'finished', bingoOpen: false, claims: [...line, ...claimsFor(playing, 'bingo', winners, 'won')] },
      },
    ],
  };
}

function bingoClaimsOneBySecondThenWinners(perPlayer: WinningCards): Scenario {
  const { playing, winners, line } = bingoGame(perPlayer);
  const pending = claimsFor(playing, 'bingo', winners, 'pending');
  return {
    role: 'display',
    steps: [
      ...winners.map((_, index) => ({ afterMs: index * 1000, world: { ...playing, claims: [...line, ...pending.slice(0, index + 1)] } })),
      {
        afterMs: winners.length * 1000 + 2000,
        world: { ...playing, phase: 'finished', bingoOpen: false, claims: [...line, ...claimsFor(playing, 'bingo', winners, 'won')] },
      },
    ],
  };
}

function lineClaimAfterNewBall(claimAfterMs: number): Scenario {
  const { playing, winners } = lineGame([1]);
  const beforeBall = { ...playing, drawn: playing.drawn.slice(0, -1) };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: beforeBall },
      { afterMs: 1000, world: playing },
      { afterMs: 1000 + claimAfterMs, world: { ...playing, claims: claimsFor(playing, 'line', winners, 'pending') } },
    ],
  };
}

type Verdict = 'won' | 'rejected';

interface ClaimRound {
  readonly figure: Figure;
  readonly verdicts: readonly Verdict[];
}

const CLAIM_EVERY_MS = 1000;
const VERDICT_AFTER_MS = 2000;
const CELEBRATION_MS = 9000;
const MISSING_PER_REJECTED = 2;

function figureNumbers(figure: Figure, target: CardView): number[] {
  return figure === 'line' ? rowOf(target) : numbersOf(target);
}

/** Every claimant is a different player with one card; rejected cards miss a few numbers of their figure so the claim is false. */
function claimRounds(rounds: readonly ClaimRound[]): Scenario {
  const claimants = rounds.reduce((total, round) => total + round.verdicts.length, 0);
  const table = players(Math.max(claimants + 1, 6));
  let next = 0;
  const plan = rounds.map((round) => ({
    figure: round.figure,
    claims: round.verdicts.map((verdict) => ({ verdict, card: table[next++]!.cards[0]! })),
  }));

  const needed = new Set(plan.flatMap((round) => round.claims.filter((claim) => claim.verdict === 'won').flatMap((claim) => figureNumbers(round.figure, claim.card))));
  const missing = new Set(
    plan.flatMap((round) =>
      round.claims
        .filter((claim) => claim.verdict === 'rejected')
        .flatMap((claim) => figureNumbers(round.figure, claim.card).filter((number) => !needed.has(number)).slice(0, MISSING_PER_REJECTED)),
    ),
  );
  const drawnFor = (round: (typeof plan)[number]) =>
    round.claims.flatMap((claim) => figureNumbers(round.figure, claim.card)).filter((number) => !missing.has(number));

  let drawn = withExtraBalls([], 6).filter((number) => !missing.has(number));
  let world: World = { ...BASE_WORLD, players: table, drawn };
  let at = 0;
  const steps: SandboxStep[] = [];
  for (const round of plan) {
    drawn = [...new Set([...drawn, ...drawnFor(round)])];
    world = { ...world, drawn };
    const settled = world.claims;
    const pending = round.claims.map((claim) => claimsFor(world, round.figure, [claim.card], 'pending')[0]!);
    pending.forEach((_, index) => {
      steps.push({ afterMs: at, world: { ...world, claims: [...settled, ...pending.slice(0, index + 1)] } });
      at += CLAIM_EVERY_MS;
    });
    at += VERDICT_AFTER_MS - CLAIM_EVERY_MS;
    const judged = round.claims.map((claim) => claimsFor(world, round.figure, [claim.card], claim.verdict)[0]!);
    const anyWon = round.claims.some((claim) => claim.verdict === 'won');
    world = {
      ...world,
      claims: [...settled, ...judged],
      ...(anyWon && round.figure === 'line' ? { lineOpen: false } : {}),
      ...(anyWon && round.figure === 'bingo' ? { lineOpen: false, bingoOpen: false, phase: 'finished' as const } : {}),
    };
    steps.push({ afterMs: at, world });
    at += CELEBRATION_MS;
  }
  return { role: 'display', steps };
}

function verdicts(won: number, rejected: number): Verdict[] {
  return [...Array<Verdict>(won).fill('won'), ...Array<Verdict>(rejected).fill('rejected')];
}

function interleaved(won: number, rejected: number): Verdict[] {
  const all = verdicts(won, rejected);
  return all.map((_, index) => all[index % 2 === 0 ? index / 2 : all.length - 1 - (index - 1) / 2]!);
}

interface ResultsOptions {
  readonly linePercentage?: number;
  readonly bingoPercentage?: number;
  readonly priceCents?: number;
  readonly rounding?: boolean;
  readonly carryOverCents?: number;
  /** The bingo is won by the same players as the line instead of by other players. */
  readonly sameWinners?: boolean;
}

const EXTRA_POT_STEP_MS = 4000;

function extraPotWorld(amountCents: number, gameNumber = 1): World {
  return {
    ...BASE_WORLD,
    gameNumber,
    phase: 'cardSelection',
    rounding: true,
    extraPotCents: amountCents,
    players: players(8, 2).map((player) => ({ ...player, paid: player.id % 2 === 0 })),
  };
}

function extraPotSteps(amounts: readonly number[], gameNumber = 1): Scenario {
  const [first = 0, ...changes] = amounts;
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: extraPotWorld(first, gameNumber) },
      ...changes.map((amountCents, index) => ({
        afterMs: (index + 1) * EXTRA_POT_STEP_MS,
        world: extraPotWorld(amountCents, gameNumber),
        events: [{ type: 'extraPotChanged' as const, amountCents }],
      })),
    ],
  };
}

function abortedGame(): Scenario {
  const table = players(8, 2).map((player) => ({ ...player, paid: player.id % 2 === 0 }));
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: { ...BASE_WORLD, gameNumber: 2, phase: 'drawing', players: table, drawn: withExtraBalls([], 20) } },
      {
        afterMs: 5000,
        world: { ...BASE_WORLD, gameNumber: 2, phase: 'cardSelection', players: table },
        events: [{ type: 'gameAborted' as const, game: 2 }],
      },
    ],
  };
}

function results(linePerPlayer: WinningCards, bingoPerPlayer: WinningCards, options: ResultsOptions = {}): Scenario {
  const { sameWinners = false, ...settings } = options;
  const table = players(Math.max(linePerPlayer.length, bingoPerPlayer.length, 6), Math.max(1, ...linePerPlayer, ...bingoPerPlayer));
  const lineCards = winningCards(table, linePerPlayer);
  const bingoCards = winningCards(sameWinners ? table : [...table].reverse(), bingoPerPlayer);
  const drawn = withExtraBalls([...new Set([...lineCards.flatMap((target) => rowOf(target)), ...bingoCards.flatMap(numbersOf)])], 2);
  const playing: World = { ...BASE_WORLD, ...settings, players: table, drawn, phase: 'finished', lineOpen: false, bingoOpen: false };
  const claims = [...claimsFor(playing, 'line', lineCards, 'won'), ...claimsFor(playing, 'bingo', bingoCards, 'won')];
  return { role: 'display', steps: [{ afterMs: 0, world: { ...playing, claims } }] };
}

const NO_SHARE = { linePercentage: 30, bingoPercentage: 70 } as const;

function withoutSome(drawn: readonly number[], numbers: readonly number[], kept: readonly number[] = []): number[] {
  const missing = new Set(numbers.filter((number) => !kept.includes(number)).slice(0, MISSING_PER_REJECTED));
  return drawn.filter((number) => !missing.has(number));
}

function overlapTable() {
  const table = players(6);
  const [first, second, third] = table.map((player) => player.cards[0]!);
  return { table, first: first!, second: second!, third: third! };
}

function bingoClaimDuringLineCelebration(verdict: Verdict): Scenario {
  const { table, first, second } = overlapTable();
  const full = withExtraBalls([...new Set([...rowOf(first), ...numbersOf(second)])], 4);
  const drawn = verdict === 'won' ? full : withoutSome(full, numbersOf(second), rowOf(first));
  const playing: World = { ...BASE_WORLD, players: table, drawn };
  const line = claimsFor(playing, 'line', [first], 'won');
  const afterLine: World = { ...playing, lineOpen: false, claims: line };
  const judged: World =
    verdict === 'won'
      ? { ...afterLine, phase: 'finished', bingoOpen: false, claims: [...line, ...claimsFor(playing, 'bingo', [second], 'won')] }
      : { ...afterLine, claims: [...line, ...claimsFor(playing, 'bingo', [second], 'rejected')] };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: { ...playing, claims: claimsFor(playing, 'line', [first], 'pending') } },
      { afterMs: 1000, world: afterLine },
      { afterMs: 4000, world: { ...afterLine, claims: [...line, ...claimsFor(playing, 'bingo', [second], 'pending')] } },
      { afterMs: 7000, world: judged },
    ],
  };
}

function lineClaimDuringRejection(): Scenario {
  const { table, first, third } = overlapTable();
  const drawn = withoutSome(withExtraBalls([...new Set([...rowOf(first), ...rowOf(third)])], 6), rowOf(first), rowOf(third));
  const playing: World = { ...BASE_WORLD, players: table, drawn };
  const rejected = claimsFor(playing, 'line', [first], 'rejected');
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: { ...playing, claims: claimsFor(playing, 'line', [first], 'pending') } },
      { afterMs: 1500, world: { ...playing, claims: rejected } },
      { afterMs: 3500, world: { ...playing, claims: [...rejected, ...claimsFor(playing, 'line', [third], 'pending')] } },
      { afterMs: 6500, world: { ...playing, lineOpen: false, claims: [...rejected, ...claimsFor(playing, 'line', [third], 'won')] } },
    ],
  };
}

function lineClaimWhilePaused(): Scenario {
  const { table, third } = overlapTable();
  const playing: World = { ...BASE_WORLD, players: table, drawn: withExtraBalls(rowOf(third), 8), autoDrawSeconds: 10 };
  const won: World = { ...playing, phase: 'paused', lineOpen: false, claims: claimsFor(playing, 'line', [third], 'won') };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: playing },
      { afterMs: 1000, world: { ...playing, phase: 'paused' } },
      { afterMs: 3000, world: { ...playing, phase: 'paused', claims: claimsFor(playing, 'line', [third], 'pending') } },
      { afterMs: 6000, world: won },
      { afterMs: 12000, world: { ...won, phase: 'drawing' } },
    ],
  };
}

function duringLineCelebration(change: (world: World) => World, changeAtMs: number, back?: number): Scenario {
  const { table, first } = overlapTable();
  const playing: World = { ...BASE_WORLD, players: table, drawn: withExtraBalls(rowOf(first), 6) };
  const won: World = { ...playing, lineOpen: false, claims: claimsFor(playing, 'line', [first], 'won') };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: playing },
      { afterMs: 1000, world: won },
      { afterMs: changeAtMs, world: change(won) },
      ...(back === undefined ? [] : [{ afterMs: back, world: won }]),
    ],
  };
}

function rejectedClaim(): Scenario {
  const table = players(6);
  const claimed = table[0]!.cards[0]!;
  const playing: World = { ...BASE_WORLD, players: table, drawn: withExtraBalls(rowOf(claimed).slice(0, 4), 12) };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: { ...playing, claims: claimsFor(playing, 'line', [claimed], 'pending') } },
      { afterMs: 3000, world: { ...playing, claims: claimsFor(playing, 'line', [claimed], 'rejected') } },
    ],
  };
}

function paused(): Scenario {
  const playing: World = { ...BASE_WORLD, players: players(6), drawn: withExtraBalls([], 20), autoDrawSeconds: 10 };
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: playing },
      { afterMs: 2000, world: { ...playing, phase: 'paused' } },
    ],
  };
}

function drawing(balls: number): Scenario {
  return { role: 'display', steps: [{ afterMs: 0, world: { ...BASE_WORLD, players: players(8, 2), drawn: withExtraBalls([], balls) } }] };
}

function playerWithSixCards(): Scenario {
  const table = players(6, 6);
  return { role: 'player', steps: [{ afterMs: 0, world: { ...BASE_WORLD, players: table, drawn: withExtraBalls([], 40) } }] };
}

function playerStageOff(taking: boolean): Scenario {
  const table = players(6, 6).map((player) => (player.id === BASE_WORLD.me && !taking ? { ...player, resting: true } : player));
  return {
    role: 'player',
    steps: [{ afterMs: 0, world: { ...BASE_WORLD, players: table, drawn: withExtraBalls([], 40), autoDrawSeconds: 10, playerStageVisible: false } }],
  };
}

const HOST_CHANGE_EVERY_MS = 1500;

function hostChangesPlayer(): Scenario {
  const selection: World = { ...BASE_WORLD, phase: 'cardSelection', players: players(4, 2) };
  const [first, ...others] = selection.players;
  const me = first!;
  const changes: { change: HostChange; player: typeof me }[] = [
    { change: { type: 'renamed', nickname: 'Ali' }, player: { ...me, nickname: 'Ali' } },
    { change: { type: 'resting', resting: true }, player: { ...me, nickname: 'Ali', resting: true } },
    { change: { type: 'resting', resting: false }, player: { ...me, nickname: 'Ali' } },
    { change: { type: 'cardsAdded', cards: [me.cards[0]!.id] }, player: { ...me, nickname: 'Ali' } },
    { change: { type: 'cardsReleased', cards: [me.cards[1]!.id] }, player: { ...me, nickname: 'Ali', cards: me.cards.slice(0, 1) } },
    { change: { type: 'paid', paid: true }, player: { ...me, nickname: 'Ali', cards: me.cards.slice(0, 1), paid: true } },
  ];
  return {
    role: 'player',
    steps: [
      { afterMs: 0, world: { ...selection, players: [{ ...me, cards: me.cards.slice(1) }, ...others] } },
      ...changes.map(({ change, player }, index) => ({
        afterMs: (index + 1) * HOST_CHANGE_EVERY_MS,
        world: { ...selection, players: [player, ...others] },
        events: [{ type: 'changedByHost', change } as const, { type: 'playerConnection', player: others[0]!.id, connected: true } as const],
      })),
    ],
  };
}

function playerExpelled(): Scenario {
  const selection: World = { ...BASE_WORLD, phase: 'cardSelection', players: players(6, 2) };
  const [expelled, ...others] = selection.players;
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world: selection },
      {
        afterMs: 1500,
        world: { ...selection, players: others },
        events: [{ type: 'playerExpelled', nickname: expelled!.nickname } as const],
      },
    ],
  };
}

function crowdedSelection(count: number): SandboxPlayer[] {
  return players(count, 3).map((player) => ({
    ...player,
    cards: player.cards.slice(0, player.id % 4),
    connected: player.id % 5 !== 0,
    resting: player.id % 11 === 0,
    paid: player.id % 4 !== 0 && player.id % 3 === 0 && player.id % 11 !== 0,
  }));
}

function gameStartsPlayer(paid: boolean): () => Scenario {
  return () => {
    const table = players(4, 2).map((player) => ({ ...player, paid: player.id === 1 ? paid : true }));
    const selection: World = { ...BASE_WORLD, phase: 'cardSelection', players: table };
    return {
      role: 'player',
      steps: [
        { afterMs: 0, world: selection },
        { afterMs: 1500, world: { ...selection, phase: 'drawing' }, events: [{ type: 'drawingStarted', game: 1, prizePoolCents: 600 }] },
      ],
    };
  };
}

const FIRST_DRAW_MS = 1500;
const DRAW_EVERY_MS = 6000;
const SPECIAL_NUMBERS = Object.keys(SPECIAL_SCENES).map(Number);

/** Draws `balls` one by one, the way the host or auto-draw would, starting with a few balls already out. */
function ballByBall(balls: readonly number[]): Scenario {
  const start = withExtraBalls([], 5).filter((number) => !balls.includes(number));
  const world: World = { ...BASE_WORLD, players: players(6) };
  return {
    role: 'display',
    steps: [0, ...balls.map((_, index) => index + 1)].map((count) => ({
      afterMs: count === 0 ? 0 : FIRST_DRAW_MS + (count - 1) * DRAW_EVERY_MS,
      world: { ...world, drawn: [...start, ...balls.slice(0, count)] },
    })),
  };
}

const SPECIAL_REPEATS = 10;
const SPECIAL_EVERY_MS = 10000;
const SPECIAL_TAKEN_BACK_MS = 8500;

/** Draws one special ball again and again, taking it back in between, to watch its scene repeatedly. */
function specialNumber(ball: number): Scenario {
  const start = withExtraBalls([], 5).filter((number) => number !== ball);
  const world: World = { ...BASE_WORLD, players: players(6), drawn: start };
  const repeats = Array.from({ length: SPECIAL_REPEATS }, (_, index) => FIRST_DRAW_MS + index * SPECIAL_EVERY_MS);
  return {
    role: 'display',
    steps: [
      { afterMs: 0, world },
      ...repeats.flatMap((at) => [
        { afterMs: at, world: { ...world, drawn: [...start, ball] } },
        { afterMs: at + SPECIAL_TAKEN_BACK_MS, world },
      ]),
    ],
  };
}

const STATS_GAMES = 3;

function withSessionStats(scenario: Scenario, me = BASE_WORLD.me): Scenario {
  return {
    ...scenario,
    steps: scenario.steps.map((step) => ({ ...step, world: { ...step.world, me, stats: madeUpStats(step.world.players, STATS_GAMES) } })),
  };
}

function gala(view: GalaView): Scenario {
  return { role: 'display', steps: [{ afterMs: 0, world: { ...BASE_WORLD, phase: 'finished', players: players(6), gala: view } }] };
}

function galaPlayerNotice(): Scenario {
  const table = players(6);
  const between: World = { ...BASE_WORLD, phase: 'cardSelection', gameNumber: 3, players: table };
  const view = madeUpGala(table);
  return {
    role: 'player',
    steps: [
      { afterMs: 0, world: between },
      { afterMs: 1500, world: { ...between, gala: view }, events: [{ type: 'sessionClosed', gala: view }] },
    ],
  };
}

function statsBetweenGames(): Scenario {
  const table = players(6, 2).map((player, index) => ({ ...player, paid: index % 2 === 0 }));
  return withSessionStats({
    role: 'display',
    steps: [{ afterMs: 0, world: { ...BASE_WORLD, gameNumber: STATS_GAMES + 1, phase: 'cardSelection', players: table } }],
  });
}

const SHUFFLE_EVERY_MS = 4000;
const SHUFFLE_PASSES = [2, 1, 1];
const SHUFFLE_ORDERS = [
  [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11],
  [11, 2, 8, 5, 0, 9, 3, 6, 10, 1, 7, 4],
  [5, 10, 0, 7, 3, 11, 8, 1, 6, 4, 9, 2],
];

/** Players take turns getting a burst of balls on their first row, so a different one jumps to the top every few balls. */
function standingsShuffle(): Scenario {
  const table = players(12);
  const allRows = table.flatMap((player) => [0, 1, 2].map((row) => rowOf(player.cards[0]!, row)));
  const drawn: number[] = [];
  const completesALine = (number: number) => allRows.some((row) => row.every((n) => n === number || drawn.includes(n)));
  SHUFFLE_PASSES.forEach((balls, pass) => {
    for (const index of SHUFFLE_ORDERS[pass]!) {
      rowOf(table[index]!.cards[0]!)
        .filter((number) => !drawn.includes(number))
        .filter((number) => !completesALine(number))
        .slice(0, balls)
        .forEach((number) => {
          if (!completesALine(number)) drawn.push(number);
        });
    }
  });
  const world: World = { ...BASE_WORLD, players: table };
  return {
    role: 'display',
    steps: [0, ...drawn.map((_, index) => index + 1)].map((count) => ({
      afterMs: count * SHUFFLE_EVERY_MS,
      world: { ...world, drawn: drawn.slice(0, count) },
    })),
  };
}

const FULL_GAME_DRAW_MS = 3500;
const FULL_GAME_VERDICT_MS = 3000;
const FULL_GAME_CELEBRATION_MS = 8000;

function interleave(...lists: readonly (readonly number[])[]): number[] {
  const longest = Math.max(...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, index) => lists.flatMap((list) => (index < list.length ? [list[index]!] : []))).flat();
}

/** A whole game on the display: lobby, a wrong line, the line, a pause, a wrong bingo and the bingo. */
function fullGame(): Scenario {
  const table = players(8);
  const [lineCard, bingoCard, wrongLineCard, wrongBingoCard] = [0, 1, 2, 3].map((index) => table[index]!.cards[0]!);
  const line = rowOf(lineCard!);
  const bingo = numbersOf(bingoCard!).filter((number) => !line.includes(number));
  const filler = withExtraBalls([...line, ...bingo], 8, 3).slice(0, 8);
  const beforeLine = interleave(filler.slice(0, 4), bingo.slice(0, 4), line.slice(0, -1));
  const afterLine = interleave(filler.slice(4), bingo.slice(4, -1));

  const steps: SandboxStep[] = [];
  let at = 0;
  let world: World = { ...BASE_WORLD, phase: 'cardSelection', players: table };
  const push = (change: Partial<World>, waitMs: number) => {
    world = { ...world, ...change };
    steps.push({ afterMs: at, world });
    at += waitMs;
  };
  const draw = (balls: readonly number[]) => balls.forEach((ball) => push({ drawn: [...world.drawn, ball] }, FULL_GAME_DRAW_MS));
  const claim = (figure: Figure, target: CardView, verdict: 'won' | 'rejected', change: Partial<World> = {}) => {
    const settled = world.claims;
    push({ claims: [...settled, ...claimsFor(world, figure, [target], 'pending')] }, FULL_GAME_VERDICT_MS);
    push({ ...change, claims: [...settled, ...claimsFor(world, figure, [target], verdict)] }, FULL_GAME_CELEBRATION_MS);
  };

  push({}, 6000);
  push({ phase: 'drawing' }, 1500);
  draw(beforeLine.slice(0, 6));
  claim('line', wrongLineCard!, 'rejected');
  draw(beforeLine.slice(6));
  draw(line.slice(-1));
  claim('line', lineCard!, 'won', { lineOpen: false });
  push({ phase: 'paused' }, 8000);
  push({ phase: 'drawing' }, 1500);
  draw(afterLine.slice(0, 5));
  claim('bingo', wrongBingoCard!, 'rejected');
  draw(afterLine.slice(5));
  draw(bingo.slice(-1));
  claim('bingo', bingoCard!, 'won', { bingoOpen: false, phase: 'finished' });
  return { role: 'display', steps };
}

export const SCENARIO_GROUPS: Readonly<Record<string, Readonly<Record<string, () => Scenario>>>> = {
  'Ball calling': {
    'draw-special-numbers': () => ballByBall(SPECIAL_NUMBERS),
    'draw-twelve-balls': () => ballByBall(withExtraBalls(SPECIAL_NUMBERS, 12, 7).slice(0, 12)),
    'standings-shuffle': standingsShuffle,
    'full-game': fullGame,
  },
  Statistics: {
    'stats-display-rotation': statsBetweenGames,
    'stats-results': () => withSessionStats({ ...results([1], [1]), role: 'host' }),
    'stats-results-nothing-won': () => withSessionStats({ ...results([1], [1]), role: 'player' }, 5),
  },
  'Awards gala': {
    'gala-display': () => gala(madeUpGala(players(6))),
    'gala-every-award': () => gala(everyAwardGala(players(6))),
    'gala-transitions': () => gala(madeUpGala(players(6), 5, 3)),
    'gala-three-awards-two-places': () => gala(madeUpGala(players(6), 3, 2)),
    'gala-closed-without-gala': () => ({
      role: 'display',
      steps: [{ afterMs: 0, world: { ...BASE_WORLD, phase: 'cardSelection', players: players(4), closed: true } }],
    }),
    'gala-player-notice': galaPlayerNotice,
  },
  'Special numbers': Object.fromEntries(SPECIAL_NUMBERS.map((ball) => [`special-${ball}`, () => specialNumber(ball)])),
  'Line claims': {
    'five-line-claims': () => lineClaims(each(5)),
    'five-line-claims-one-by-second': () => lineClaimsOneBySecond(each(5)),
  },
  'Line winners': {
    'five-line-winners': () => lineWinners(each(5)),
    'twelve-line-winners': () => lineWinners(each(12)),
  },
  'Line, several cards each': {
    'one-player-two-line-cards': () => lineWinners([2]),
    'one-player-three-line-cards': () => lineWinners([3]),
    'two-players-two-line-cards-each': () => lineWinners(each(2, 2)),
    'three-players-two-line-cards-each': () => lineWinners(each(3, 2)),
    'four-players-three-line-cards-each': () => lineWinners(each(4, 3)),
    'three-players-line-cards-3-1-2': () => lineWinners([3, 1, 2]),
  },
  'Bingo winners': {
    'one-bingo-winner': () => bingoWinners([1]),
    'five-bingo-winners': () => bingoWinners(each(5)),
    'ten-bingo-claims-then-winners': () => bingoClaimsOneBySecondThenWinners(each(10)),
  },
  'Bingo, several cards each': {
    'one-player-two-bingo-cards': () => bingoWinners([2]),
    'two-players-two-bingo-cards-each': () => bingoWinners(each(2, 2)),
    'three-players-two-bingo-cards-each': () => bingoWinners(each(3, 2)),
    'four-players-three-bingo-cards-each': () => bingoWinners(each(4, 3)),
    'three-players-bingo-cards-3-1-2': () => bingoWinners([3, 1, 2]),
    'three-players-bingo-claims-2-1-2-then-winners': () => bingoClaimsOneBySecondThenWinners([2, 1, 2]),
  },
  'Won and rejected': {
    'line-1-won-1-rejected': () => claimRounds([{ figure: 'line', verdicts: interleaved(1, 1) }]),
    'line-2-won-3-rejected': () => claimRounds([{ figure: 'line', verdicts: interleaved(2, 3) }]),
    'bingo-1-won-2-rejected': () => claimRounds([{ figure: 'bingo', verdicts: interleaved(1, 2) }]),
    'bingo-3-won-2-rejected': () => claimRounds([{ figure: 'bingo', verdicts: interleaved(3, 2) }]),
    'line-2-won-1-rejected-then-bingo-1-won-3-rejected': () =>
      claimRounds([
        { figure: 'line', verdicts: interleaved(2, 1) },
        { figure: 'bingo', verdicts: interleaved(1, 3) },
      ]),
  },
  'All rejected': {
    'rejected-claim': rejectedClaim,
    'line-3-rejected': () => claimRounds([{ figure: 'line', verdicts: verdicts(0, 3) }]),
    'line-6-rejected': () => claimRounds([{ figure: 'line', verdicts: verdicts(0, 6) }]),
    'bingo-2-rejected': () => claimRounds([{ figure: 'bingo', verdicts: verdicts(0, 2) }]),
    'bingo-5-rejected': () => claimRounds([{ figure: 'bingo', verdicts: verdicts(0, 5) }]),
    'line-4-rejected-then-bingo-3-rejected': () =>
      claimRounds([
        { figure: 'line', verdicts: verdicts(0, 4) },
        { figure: 'bingo', verdicts: verdicts(0, 3) },
      ]),
  },
  'Results with Game Master share': {
    'results-share-1-line-1-bingo': () => results([1], [1]),
    'results-share-same-player-wins-line-and-bingo': () => results([1], [1], { sameWinners: true }),
    'results-share-line-tie-2-players': () => results(each(2), [1]),
    'results-share-bingo-tie-3-players': () => results([1], each(3)),
    'results-share-line-2-cards-one-player': () => results([2], [1]),
    'results-share-bingo-2-cards-one-player': () => results([1], [2]),
    'results-share-uneven-cards-3-1-2': () => results([3, 1, 2], [3, 1, 2]),
    'results-share-same-players-several-cards': () => results([2, 1], [1, 2], { sameWinners: true }),
    'results-share-no-line-winner': () => results([], [1]),
    'results-share-half-for-game-master': () => results([1], [2], { linePercentage: 10, bingoPercentage: 40 }),
  },
  'Results without Game Master share': {
    'results-no-share-1-line-1-bingo': () => results([1], [1], NO_SHARE),
    'results-no-share-same-player-wins-line-and-bingo': () => results([1], [1], { ...NO_SHARE, sameWinners: true }),
    'results-no-share-line-tie-2-players': () => results(each(2), [1], NO_SHARE),
    'results-no-share-bingo-tie-2-players': () => results([1], each(2), NO_SHARE),
    'results-no-share-line-2-cards-one-player': () => results([2], [1], NO_SHARE),
    'results-no-share-bingo-2-cards-one-player': () => results([1], [2], NO_SHARE),
    'results-no-share-uneven-cards-3-1-2': () => results([3, 1, 2], [2, 1, 3], { ...NO_SHARE, priceCents: 200 }),
    'results-no-share-no-line-winner': () => results([], [1], NO_SHARE),
    'results-rounding-to-extra-pot': () => results([3, 1], [1, 2], { rounding: true, carryOverCents: 14 }),
    'results-rounding-cents-to-game-master': () => results(each(3), each(3), { ...NO_SHARE, priceCents: 167 }),
  },
  'Results, many winners': {
    'results-6-line-5-bingo': () => results(each(6), each(5)),
    'results-10-line-3-bingo': () => results(each(10), [1, 2, 1]),
    'results-12-line-12-bingo': () => results(each(12), each(12)),
    'results-12-line-12-bingo-no-share': () => results(each(12), each(12), { ...NO_SHARE, priceCents: 200 }),
    'results-16-line-16-bingo-two-cards-each': () => results(each(16, 2), each(16, 2)),
  },
  'Overlapping messages': {
    'line-claim-before-ball-is-called': () => lineClaimAfterNewBall(1200),
    'line-claim-while-ball-is-called': () => lineClaimAfterNewBall(3000),
    'bingo-claim-during-line-celebration-then-won': () => bingoClaimDuringLineCelebration('won'),
    'bingo-claim-during-line-celebration-then-rejected': () => bingoClaimDuringLineCelebration('rejected'),
    'line-claim-during-rejection-then-won': lineClaimDuringRejection,
    'line-claim-while-paused-then-won': lineClaimWhilePaused,
    'pause-during-line-celebration': () => duringLineCelebration((world) => ({ ...world, phase: 'paused' }), 4000, 9000),
    'new-ball-during-line-celebration': () =>
      duringLineCelebration((world) => ({ ...world, drawn: withExtraBalls(world.drawn, 1, 7) }), 4000),
  },
  'Extra pot': {
    'extra-pot-set': () => extraPotSteps([0, 150]),
    'extra-pot-changed-several-times': () => extraPotSteps([150, 80, 225, 0]),
    'extra-pot-carried-over-then-raised': () => extraPotSteps([14, 50], 2),
    'extra-pot-then-game-starts': () => ({
      role: 'display',
      steps: [
        ...extraPotSteps([0, 150]).steps,
        { afterMs: 9000, world: { ...extraPotWorld(150), phase: 'drawing', extraPotCents: 0 }, events: [{ type: 'drawingStarted', game: 1, prizePoolCents: 950 }] },
      ],
    }),
  },
  'Unclaimed figures': {
    'line-claimed-and-unclaimed': unclaimedLine,
    'line-unclaimed-only': unclaimedOnly,
  },
  'Aborted game': {
    'game-aborted': abortedGame,
  },
  'Card scanner': {
    'scan-live-camera': scanning('camera', 'clean'),
    'scan-adjust-corners': scanning('adjust', 'clean'),
    'scan-reading': scanning('read', 'endless'),
    'scan-failed': scanning('read', 'failing'),
    'scan-numbers-to-check': scanning('read', 'toCheck'),
    'scan-clean': scanning('read', 'clean'),
    'scan-real-reader': scanning('read', 'real'),
  },
  'Game state': {
    'card-selection': () => ({
      role: 'host',
      steps: [{ afterMs: 0, world: { ...BASE_WORLD, phase: 'cardSelection', players: players(8, 2).map((player) => ({ ...player, cards: player.cards.slice(0, player.id % 3), connected: player.id % 3 !== 1, paid: player.id % 6 === 2 })) } }],
    }),
    'card-selection-24-players': () => ({
      role: 'host',
      steps: [{ afterMs: 0, world: { ...BASE_WORLD, phase: 'cardSelection', players: crowdedSelection(24) } }],
    }),
    'host-changes-player': hostChangesPlayer,
    'player-expelled': playerExpelled,
    'game-starts-paid-player': gameStartsPlayer(true),
    'game-starts-unpaid-player': gameStartsPlayer(false),
    paused,
    'drawing-30-balls': () => drawing(30),
    'auto-draw-running': () => ({
      role: 'host',
      steps: [{ afterMs: 0, world: { ...BASE_WORLD, players: players(8, 2), drawn: withExtraBalls([], 12), autoDrawSeconds: 8 } }],
    }),
    'player-six-cards': playerWithSixCards,
    'player-stage-off': () => playerStageOff(true),
    'player-stage-off-resting': () => playerStageOff(false),
  },
};

const QUIET_START_MS = 1500;

/** The display only announces claims that arrive after it connects, so claims waiting from the first step come a moment later. */
function withQuietStart(scenario: Scenario): Scenario {
  const first = scenario.steps[0];
  const waiting = first?.world.claims.some((claim) => claim.status === 'pending') ?? false;
  if (scenario.role !== 'display' || !first || !waiting) return scenario;
  const quiet = { afterMs: 0, world: { ...first.world, claims: first.world.claims.filter((claim) => claim.status !== 'pending') } };
  return { ...scenario, steps: [quiet, ...scenario.steps.map((step) => ({ ...step, afterMs: step.afterMs + QUIET_START_MS }))] };
}

export const SCENARIOS: Readonly<Record<string, () => Scenario>> = Object.fromEntries(
  Object.values(SCENARIO_GROUPS)
    .flatMap((group) => Object.entries(group))
    .map(([name, build]) => [name, () => withQuietStart(build())]),
);

export const ACTIVE_SCENARIO = 'ten-bingo-claims-then-winners';
