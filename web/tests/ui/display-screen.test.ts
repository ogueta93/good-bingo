import { act, fireEvent, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { GameView } from '../../src/lib/protocol/GameView';
import type { PlayerSummary } from '../../src/lib/protocol/PlayerSummary';
import type { ProbabilitiesView } from '../../src/lib/protocol/ProbabilitiesView';
import type { PublicView } from '../../src/lib/protocol/PublicView';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { formatMoney } from '../../src/ui/i18n/format';
import { SCENE_MS, sceneStartMs, type PhraseStarts } from '../../src/domain/special-numbers';
import phraseStarts from '../../src/assets/sound/voice/phrase-starts.json';
import { BALL_SHOWN_MS } from '../../src/lib/protocol/ballTiming';
import { renderApp } from '../support/app';
import { numberDraws, playerStats, sessionStats } from '../support/stats';
import { access, FakeAudioPlayer, MemoryVoicePreference } from '../support/fakes';
import { hostView, player } from '../support/host-view';
import { CARD_A_ROWS, CARD_B_ROWS, freeCard } from '../support/player-view';

const DISPLAY = access({ gameCode: 'ABC123', role: 'display', token: 'display-token', player: null });
const ANA = player(1, 'Ana', { cards: 2, paid: true });
const LUIS = player(2, 'Luis', { cards: 1, paid: true });
const RAQUEL = player(3, 'Raquel', { cards: 3, resting: true });

interface Changes {
  readonly game?: Partial<GameView>;
  readonly public?: Partial<PublicView>;
}

function displayView(changes: Changes = {}): SessionView {
  const base = hostView({ game: changes.game, public: { players: [ANA, LUIS, RAQUEL], ...changes.public } });
  return { ...base, role: 'display', me: null, host: null, ownCards: [] };
}

function drawing(
  players: PlayerSummary[],
  game: Partial<GameView> = {},
  probabilities: ProbabilitiesView | null = null,
): SessionView {
  return displayView({ game: { phase: 'drawing', drawn: [2, 23, 45], ...game }, public: { players, probabilities } });
}

function chances(line: Record<number, number>, bingo: Record<number, number> = {}): ProbabilitiesView {
  const entries = (percents: Record<number, number>) =>
    Object.entries(percents).map(([id, percent]) => ({ player: Number(id), percent }));
  return { line: entries(line), bingo: entries(bingo) };
}

const money = (cents: number) => formatMoney(cents, 'es').replace(/\s/g, ' ');

function stubLayout(width: number, height: number) {
  const client = (value: number) => ({ configurable: true, get: () => value });
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', client(width));
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', client(height));
  });
  afterAll(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });
}

beforeAll(() => {
  Element.prototype.animate ??= function animate() {
    const animation = {
      onfinish: null as (() => void) | null,
      cancel() {},
      finish() {},
      currentTime: 0,
      playState: 'finished',
    };
    void Promise.resolve().then(() => animation.onfinish?.());
    return animation as unknown as Animation;
  };
});

function claim(id: number, card: number, playerId: number, figure: ClaimView['figure'], status: ClaimView['status']): ClaimView {
  return { id, card, player: playerId, figure, position: 3, status, correct: status !== 'rejected', marks: [] };
}

async function displayApp(view: SessionView, audio = new FakeAudioPlayer(), voice = new MemoryVoicePreference(false)) {
  const app = renderApp({ name: 'role', role: 'display', gameCode: 'ABC123' }, [DISPLAY], () => {}, audio, voice);
  await act(() => {
    app.transport.latest.open();
    app.transport.latest.receive({ type: 'snapshot', view });
  });
  return app;
}

type App = Awaited<ReturnType<typeof displayApp>>;

async function update(app: App, view: SessionView) {
  await act(() => app.transport.latest.receive({ type: 'snapshot', view }));
}

const standings = () => screen.getByRole('region', { name: /^Clasificación en directo/ });
const standingNames = () =>
  within(standings())
    .getAllByRole('listitem')
    .map((row) => row.querySelector('.name')?.textContent);
const winnerCard = (nickname: string, card: number) =>
  within(screen.getByRole('region', { name: m.display_winners_label() })).queryByRole('img', {
    name: new RegExp(`^${m.display_winner({ nickname, card })}\\.`),
  });
const row = (nickname: string) => within(standings()).getByText(nickname).closest('li');

describe('display during card selection', () => {
  it('invites players with the game code and a QR link', async () => {
    await displayApp(displayView());
    expect(screen.getByText(m.display_join_title())).toBeInTheDocument();
    expect(document.querySelector('.code-value')).toHaveTextContent('ABC123');
    expect(screen.getByRole('img', { name: m.invite_players_qr_label({ gameCode: 'ABC123' }) })).toBeInTheDocument();
  });

  it('lists the players with their cards, who has paid and who is resting', async () => {
    await displayApp(displayView());
    const list = screen.getAllByRole('listitem').map((item) => item.textContent?.replace(/\s+/g, ' ').trim());
    expect(list).toEqual([
      `Ana ${m.display_player_cards({ count: 2 })} ${m.paid_badge()}`,
      `Luis ${m.display_player_cards({ count: 1 })} ${m.paid_badge()}`,
      `Raquel ${m.player_resting()}`,
    ]);
  });

  it('says when nobody has joined yet', async () => {
    await displayApp(displayView({ public: { players: [] } }));
    expect(screen.getByText(m.display_no_players())).toBeInTheDocument();
  });
});

describe('display while drawing', () => {
  it('shows the number board instead of the invitation', async () => {
    await displayApp(drawing([ANA, LUIS]));
    expect(screen.queryByText(m.display_join_title())).not.toBeInTheDocument();
    expect(document.querySelector('svg.board .cell.last')).toHaveAttribute('data-number', '45');
  });

  it('ranks the paid players for the line by their chance', async () => {
    await displayApp(
      drawing(
        [ANA, LUIS, { ...RAQUEL, paid: false }, player(4, 'Eva', { cards: 0, paid: true })],
        {},
        chances({ 1: 40, 2: 55.6, 3: 90, 4: 0 }),
      ),
    );
    expect(standings()).toHaveAccessibleName(m.display_standings_label({ figure: m.figure_line() }));
    expect(standingNames()).toEqual(['Luis', 'Ana']);
    expect(within(row('Luis')!).getByText('56%')).toBeInTheDocument();
    expect(within(row('Ana')!).getByText('40%')).toBeInTheDocument();
  });

  it('ranks for the bingo once the line is won', async () => {
    await displayApp(drawing([ANA, LUIS], { lineOpen: false }, chances({ 1: 10, 2: 90 }, { 1: 60, 2: 0.4 })));
    expect(standings()).toHaveAccessibleName(m.display_standings_label({ figure: m.figure_bingo() }));
    expect(standingNames()).toEqual(['Ana', 'Luis']);
    expect(within(row('Ana')!).getByText('60%')).toBeInTheDocument();
    expect(within(row('Luis')!).getByText('<1%')).toBeInTheDocument();
  });

  describe('when the order changes', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('marks who climbs and who drops for a while', async () => {
      const app = await displayApp(drawing([ANA, LUIS], {}, chances({ 1: 60, 2: 20 })));
      await update(app, drawing([ANA, LUIS], {}, chances({ 1: 60, 2: 80 })));
      expect(standingNames()).toEqual(['Luis', 'Ana']);
      expect(row('Luis')).toHaveClass('up');
      expect(row('Ana')).toHaveClass('down');

      await act(() => vi.advanceTimersByTime(2500));
      expect(row('Luis')).not.toHaveClass('up');
      expect(row('Ana')).not.toHaveClass('down');
    });
  });

  it('announces pending claims by nickname', async () => {
    await displayApp(drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 21, 2, 'line', 'pending')] }));
    const announcement = screen.getByRole('region', { name: m.display_claims_label() });
    expect(announcement).toHaveTextContent(m.display_claims_line({ names: 'Luis' }));
  });

  it('drops the announcement once the claim is resolved', async () => {
    const app = await displayApp(drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 21, 2, 'line', 'pending')] }));
    await update(app, drawing([ANA, LUIS], { claims: [claim(1, 21, 2, 'line', 'won')], lineOpen: false }));
    expect(screen.queryByRole('region', { name: m.display_claims_label() })).not.toBeInTheDocument();
  });

  describe('with a rejected claim', () => {
    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
    afterEach(() => vi.useRealTimers());

    it('says for a while that the claim was not correct', async () => {
      const app = await displayApp(drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 21, 2, 'line', 'pending')] }));
      await update(app, drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 21, 2, 'line', 'rejected')] }));
      expect(screen.queryByRole('region', { name: m.display_claims_label() })).not.toBeInTheDocument();
      expect(screen.getByText(m.display_rejected_line({ names: 'Luis' }))).toBeInTheDocument();

      await act(() => vi.advanceTimersByTime(6000));
      expect(screen.queryByText(m.display_rejected_line({ names: 'Luis' }))).not.toBeInTheDocument();
    });
  });
});

describe('display when the game is finished', () => {
  stubLayout(1600, 900);

  const finished = (payouts: { card: number; player: number; figure: 'line' | 'bingo' }[], carryOverCents = 0) =>
    displayView({
      public: { players: [ANA, LUIS] },
      game: {
        phase: 'finished',
        drawn: [2, 13, 23, 45, 71, 6, 18, 34, 58, 80, 8, 27, 49, 64, 87, 4, 36, 52, 77],
        lineOpen: false,
        bingoOpen: false,
        winningCards: [freeCard(21, CARD_A_ROWS), freeCard(22, CARD_B_ROWS)],
        settlement: {
          poolCents: 300,
          hostShareCents: 30,
          carryOverCents,
          payouts: payouts.map((payout) => ({ ...payout, amountCents: payout.figure === 'line' ? 60 : 210 })),
        },
      },
    });

  it('shows each winning card with its drawn numbers marked', async () => {
    await displayApp(finished([{ card: 22, player: 2, figure: 'line' }, { card: 21, player: 1, figure: 'bingo' }]));
    expect(winnerCard('Ana', 21)?.querySelectorAll('.cell.marked')).toHaveLength(15);
    expect(winnerCard('Luis', 22)?.querySelectorAll('.cell.marked')).toHaveLength(5);
    expect(screen.getByRole('heading', { name: m.settlement_title({ number: 1 }) })).toBeInTheDocument();
  });

  it('ends the prize table with the money going to the next game extra pot', async () => {
    await displayApp(finished([{ card: 21, player: 1, figure: 'bingo' }], 14));
    const row = screen.getByText(m.settlement_carry_over()).closest('li, tr, .row, div');
    expect(row).toHaveTextContent(money(14));
  });

  it('shows no extra pot row when nothing is carried over', async () => {
    await displayApp(finished([{ card: 21, player: 1, figure: 'bingo' }]));
    expect(screen.queryByText(m.settlement_carry_over())).not.toBeInTheDocument();
  });

  it('follows a correction of the winners', async () => {
    const app = await displayApp(finished([{ card: 21, player: 1, figure: 'bingo' }]));
    await update(app, finished([{ card: 22, player: 2, figure: 'bingo' }]));
    expect(winnerCard('Luis', 22)).toBeInTheDocument();
    expect(winnerCard('Ana', 21)).not.toBeInTheDocument();
  });
});

describe('display announcements', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  const extraPotAnnouncement = () => screen.queryByRole('region', { name: m.display_extra_pot_label() });

  it('announces a new extra pot for a few seconds', async () => {
    const app = await displayApp(displayView());
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'extraPotChanged', amountCents: 150 } }));
    expect(extraPotAnnouncement()).toHaveTextContent(m.display_extra_pot({ amount: money(150) }));

    await act(() => vi.advanceTimersByTime(6000));
    expect(extraPotAnnouncement()).not.toBeInTheDocument();
  });

  it('announces that the extra pot was removed', async () => {
    const app = await displayApp(displayView({ game: { extraPotCents: 150 } }));
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'extraPotChanged', amountCents: 0 } }));
    expect(extraPotAnnouncement()).toHaveTextContent(m.display_extra_pot_removed());
  });

  it('shows the extra pot beside the pool before the game', async () => {
    await displayApp(displayView({ game: { extraPotCents: 150 } }));
    expect(screen.getByText(m.extra_pot_badge({ amount: money(150) }))).toBeInTheDocument();
  });

  it('announces an aborted game for a few seconds', async () => {
    const app = await displayApp(displayView({ game: { phase: 'drawing', drawn: [42] } }));
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'gameAborted', game: 1 } }));
    const announcement = screen.getByRole('region', { name: m.display_aborted_label() });
    expect(announcement).toHaveTextContent(m.display_aborted({ number: 1 }));

    await act(() => vi.advanceTimersByTime(9000));
    expect(screen.queryByRole('region', { name: m.display_aborted_label() })).not.toBeInTheDocument();
  });

  it('announces an expelled player for a few seconds', async () => {
    const app = await displayApp(displayView());
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'playerExpelled', nickname: 'Ana' } }));
    const announcement = screen.getByRole('region', { name: m.display_expelled_label() });
    expect(announcement).toHaveTextContent(m.display_expelled({ names: 'Ana' }));

    await act(() => vi.advanceTimersByTime(6000));
    expect(screen.queryByRole('region', { name: m.display_expelled_label() })).not.toBeInTheDocument();
  });
});

describe('display win celebration', () => {
  stubLayout(1600, 900);
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  const lineClaims = (status: ClaimView['status']) => [
    claim(1, 21, 1, 'line', status),
    claim(2, 22, 1, 'line', status),
    claim(3, 23, 2, 'line', status),
  ];
  const winningCards = [freeCard(21, CARD_A_ROWS), freeCard(22, CARD_B_ROWS), freeCard(23, CARD_A_ROWS)];

  function lineWon(rounding: boolean, status: ClaimView['status']): SessionView {
    const view = drawing([ANA, LUIS], {
      prizePoolCents: 900,
      claims: lineClaims(status),
      lineOpen: status !== 'won',
      winningCards: status === 'won' ? winningCards : [],
    });
    return { ...view, public: { ...view.public, config: { ...view.public.config, rounding } } };
  }

  async function celebrate(rounding: boolean) {
    const app = await displayApp(lineWon(rounding, 'pending'));
    await update(app, lineWon(rounding, 'won'));
    return app;
  }

  const congrats = () => screen.queryByRole('region', { name: m.display_congrats_label() });
  const stickers = () => [...congrats()!.querySelectorAll('.sticker .amount')].map((sticker) => sticker.textContent?.replace(/\s/g, ' '));
  const tags = () => [...congrats()!.querySelectorAll('.tag .label')].map((tag) => tag.textContent);

  it('groups the winning cards of each player under one name tag', async () => {
    await celebrate(false);
    expect(tags()).toEqual(['Ana', 'Luis']);
    expect(congrats()!.querySelectorAll('.group.shared')).toHaveLength(1);
  });

  it('shows the total of a marquee with several cards when paid per card', async () => {
    await celebrate(false);
    expect(congrats()).toHaveTextContent(m.display_prize_per_card({ amount: money(60) }));
    expect(stickers()).toEqual([money(120)]);
  });

  it('shows every marquee total and no per-card amount with rounding', async () => {
    await celebrate(true);
    expect(congrats()).not.toHaveTextContent(m.display_prize_per_card({ amount: money(60) }));
    expect(stickers()).toEqual([money(120), money(60)]);
  });

  it('ends the line celebration after four and a half seconds, with its jingle', async () => {
    await celebrate(false);
    await act(() => vi.advanceTimersByTime(4400));
    expect(congrats()).toBeInTheDocument();
    await act(() => vi.advanceTimersByTime(200));
    await act(() => Promise.resolve());
    expect(congrats()).not.toBeInTheDocument();
  });
});

describe('display sound', () => {
  const voiceButton = () => screen.queryByRole('button', { name: m.voice_label() });
  const musicButton = () => screen.queryByRole('button', { name: m.music_button() });
  const soundOn = () => new MemoryVoicePreference(true);

  it('can be turned on and confirms it with a pop', async () => {
    const user = userEvent.setup();
    const audio = new FakeAudioPlayer();
    const voice = new MemoryVoicePreference(false);
    await displayApp(displayView(), audio, voice);
    expect(voiceButton()).toHaveAttribute('aria-pressed', 'false');
    await user.click(voiceButton()!);
    expect(audio.played).toContain('effects/pop.mp3');
    expect(voice.on).toBe(true);
    expect(voiceButton()).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls a new ball once it is shown', async () => {
    const audio = new FakeAudioPlayer();
    const app = await displayApp(drawing([ANA, LUIS]), audio, soundOn());
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 7] }));
    expect(audio.played).not.toContain('voice/es/ball-7.mp3');
    app.timer.advance(BALL_SHOWN_MS);
    expect(audio.played).toContain('voice/es/ball-7.mp3');
  });

  describe('with the draw animation', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('plays the drum, the rolling ball and the pop in step with it', async () => {
      const audio = new FakeAudioPlayer();
      const app = await displayApp(drawing([ANA, LUIS]), audio, soundOn());
      await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 7] }));
      expect(audio.played).toEqual(['effects/drum.mp3']);
      await act(() => vi.advanceTimersByTime(1650));
      expect(audio.played).toEqual(['effects/drum.mp3', 'effects/roll.mp3']);
      await act(() => vi.advanceTimersByTime(BALL_SHOWN_MS - 1650));
      expect(audio.played).toEqual(['effects/drum.mp3', 'effects/roll.mp3', 'effects/pop.mp3']);
    });
  });

  it('replays nothing on connecting', async () => {
    const audio = new FakeAudioPlayer();
    await displayApp(drawing([ANA, LUIS], { claims: [claim(1, 22, 2, 'line', 'pending')] }), audio, soundOn());
    expect(audio.played).toEqual([]);
  });

  it('announces a claim without names', async () => {
    const audio = new FakeAudioPlayer();
    const app = await displayApp(drawing([ANA, LUIS]), audio, soundOn());
    await update(app, drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 22, 2, 'line', 'pending')] }));
    expect(audio.played).toContain('voice/es/claimed-line.mp3');
  });

  it('plays the fail sound under the rejection', async () => {
    const audio = new FakeAudioPlayer();
    const app = await displayApp(
      drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 22, 2, 'bingo', 'pending')], lineOpen: false }),
      audio,
      soundOn(),
    );
    await update(app, drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 22, 2, 'bingo', 'rejected')], lineOpen: false }));
    expect(audio.played).toEqual(['effects/fail.mp3', 'voice/es/rejected-bingo.mp3']);
  });

  it('plays music in card selection, pause and at the end, but not while drawing', async () => {
    const audio = new FakeAudioPlayer();
    const app = await displayApp(displayView(), audio, soundOn());
    expect(audio.looping).not.toBeNull();
    await update(app, drawing([ANA, LUIS]));
    expect(audio.looping).toBeNull();
    await update(app, drawing([ANA, LUIS], { phase: 'paused' }));
    expect(audio.looping).not.toBeNull();
    await update(app, drawing([ANA, LUIS], { phase: 'finished' }));
    expect(audio.looping).not.toBeNull();
  });

  it('opens the music and volume panel to pick a track and set the levels', async () => {
    const user = userEvent.setup();
    const audio = new FakeAudioPlayer();
    const app = await displayApp(displayView(), audio, soundOn());
    await user.click(musicButton()!);
    const panel = screen.getByRole('dialog', { name: m.music_button() });

    await user.click(within(panel).getByRole('button', { name: 'Shop Theme' }));
    expect(audio.looping).toBe('music/shop-theme.mp3');
    expect(within(panel).getByRole('button', { name: 'Shop Theme' })).toHaveAttribute('aria-pressed', 'true');
    expect(panel).toHaveTextContent(m.sound_panel_playing({ title: 'Shop Theme' }));

    await user.click(within(panel).getByRole('button', { name: m.next_track_button() }));
    expect(audio.looping).toBe('music/two-left-socks.mp3');

    await fireEvent.input(panel.querySelector<HTMLInputElement>('#volume-music')!, { target: { value: '40' } });
    expect(app.mix.mix.music).toBe(0.4);
    expect(panel).toHaveTextContent('40%');
  });

  it('glows asking for a tap when the browser needs one first', async () => {
    const user = userEvent.setup();
    const audio = new FakeAudioPlayer(true, false);
    await displayApp(displayView(), audio, soundOn());
    expect(voiceButton()!.closest('.voice')).toHaveClass('waiting');
    audio.activated = true;
    await user.click(voiceButton()!);
    expect(voiceButton()).toHaveAttribute('aria-pressed', 'true');
    expect(voiceButton()!.closest('.voice')).not.toHaveClass('waiting');
  });

  it('offers no sound buttons when the device cannot play audio', async () => {
    await displayApp(displayView(), new FakeAudioPlayer(false));
    expect(voiceButton()).not.toBeInTheDocument();
    expect(musicButton()).not.toBeInTheDocument();
  });
});

describe('special number scenes', () => {
  const scene = () => document.querySelector<HTMLElement>('.special-scene');
  const startOf = (ball: 22 | 90) => sceneStartMs(ball, 'es', BALL_SHOWN_MS, phraseStarts as PhraseStarts);

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([
    ['on', true],
    ['off', false],
  ])('shows the scene when the voice reaches the phrase, with sound %s', async (_, sound) => {
    const app = await displayApp(drawing([ANA, LUIS]), new FakeAudioPlayer(), new MemoryVoicePreference(sound));
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 22] }));
    await act(() => vi.advanceTimersByTime(startOf(22) - 1));
    expect(scene()).toBeNull();
    await act(() => vi.advanceTimersByTime(1));
    expect(scene()).toHaveAttribute('data-ball', '22');
    await act(() => vi.advanceTimersByTime(SCENE_MS));
    expect(scene()).toBeNull();
  });

  it('shows nothing for an ordinary ball', async () => {
    const app = await displayApp(drawing([ANA, LUIS]));
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 7] }));
    await act(() => vi.advanceTimersByTime(10_000));
    expect(scene()).toBeNull();
  });

  it('shows nothing on connecting after a special ball', async () => {
    await displayApp(drawing([ANA, LUIS], { drawn: [2, 23, 45, 22] }));
    await act(() => vi.advanceTimersByTime(10_000));
    expect(scene()).toBeNull();
  });

  it('ends the scene when the next ball is drawn', async () => {
    const app = await displayApp(drawing([ANA, LUIS]));
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 90] }));
    await act(() => vi.advanceTimersByTime(startOf(90)));
    expect(scene()).toHaveAttribute('data-ball', '90');
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 90, 7] }));
    expect(scene()).toBeNull();
  });
});

describe('session statistics on the display', () => {
  const STATS_EVERY_MS = 10_000;
  const playersHeading = () => screen.queryByRole('heading', { name: m.display_players_title({ count: 3 }) });
  const statsHeading = () => screen.queryByRole('heading', { name: m.stats_title() });

  const afterTwoGames = sessionStats({
    gamesPlayed: 2,
    totalPrizesCents: 1800,
    hostShareCents: 777,
    playerRanking: [
      playerStats({ player: 1, nickname: 'Ana', totalWonCents: 1200, position: 1, linesWon: 2 }),
      playerStats({ player: 2, nickname: 'Luis', totalWonCents: 600, position: 2, bingosWon: 1 }),
      playerStats({ player: 3, nickname: 'Raquel', totalWonCents: 0, position: 3 }),
    ],
    fastestGame: { game: 2, balls: 41 },
    slowestGame: { game: 1, balls: 63 },
    numberDraws: numberDraws({ 7: 2, 3: 2 }),
    lineLeader: { player: 1, count: 2 },
    bingoLeader: { player: 2, count: 1 },
  });

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps the player list before the first game finishes', async () => {
    await displayApp(displayView());
    await act(() => vi.advanceTimersByTime(STATS_EVERY_MS * 3));
    expect(playersHeading()).toBeInTheDocument();
    expect(statsHeading()).toBeNull();
  });

  it('alternates the player list with the statistics every ten seconds', async () => {
    await displayApp(displayView({ public: { stats: afterTwoGames } }));
    expect(playersHeading()).toBeInTheDocument();
    await act(() => vi.advanceTimersByTime(STATS_EVERY_MS));
    expect(statsHeading()).toBeInTheDocument();
    expect(playersHeading()).toBeNull();
    await act(() => vi.advanceTimersByTime(STATS_EVERY_MS));
    expect(playersHeading()).toBeInTheDocument();
  });

  it('shows the podium, the games, the leaders and the numbers, but not the host share', async () => {
    await displayApp(displayView({ public: { stats: afterTwoGames } }));
    await act(() => vi.advanceTimersByTime(STATS_EVERY_MS));
    const podium = screen.getByRole('list', { name: m.stats_podium() });
    expect(within(podium).getAllByRole('listitem').map((row) => row.querySelector('.name')?.textContent?.trim())).toEqual(['Ana', 'Luis']);
    expect(screen.getByText(m.stats_game_balls({ game: 2, balls: 41 }))).toBeInTheDocument();
    expect(screen.getByText(m.stats_game_balls({ game: 1, balls: 63 }))).toBeInTheDocument();
    expect(screen.getByText(m.stats_lines_count({ count: 2 }))).toBeInTheDocument();
    expect(screen.getByText(m.stats_bingos_count({ count: 1 }))).toBeInTheDocument();
    const most = screen.getByText(m.stats_most_drawn_list()).closest('figure')!;
    expect(within(most).getAllByRole('listitem')[0]).toHaveTextContent('3');
    expect(screen.getByText(m.stats_least_drawn_list())).toBeInTheDocument();
    expect(screen.queryByText(money(777))).toBeNull();
  });
});
