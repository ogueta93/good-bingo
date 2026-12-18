import { act, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { GameView } from '../../src/lib/protocol/GameView';
import type { PlayerSummary } from '../../src/lib/protocol/PlayerSummary';
import type { PublicView } from '../../src/lib/protocol/PublicView';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { renderApp } from '../support/app';
import { access, FakeSpeaker, MemoryVoicePreference } from '../support/fakes';
import { hostView, player } from '../support/host-view';
import { CARD_A_ROWS, CARD_B_ROWS, freeCard } from '../support/player-view';

const DISPLAY = access({ gameCode: 'ABC123', role: 'display', token: 'display-token', player: null });
const ANA = player(1, 'Ana', { cards: 2 });
const LUIS = player(2, 'Luis', { cards: 1 });
const RAQUEL = player(3, 'Raquel', { cards: 3, resting: true });

interface Changes {
  readonly game?: Partial<GameView>;
  readonly public?: Partial<PublicView>;
}

function displayView(changes: Changes = {}): SessionView {
  const base = hostView({ game: changes.game, public: { players: [ANA, LUIS, RAQUEL], ...changes.public } });
  return { ...base, role: 'display', me: null, host: null, ownCards: [] };
}

function drawing(players: PlayerSummary[], game: Partial<GameView> = {}): SessionView {
  return displayView({ game: { phase: 'drawing', drawn: [2, 23, 45], ...game }, public: { players } });
}

function claim(id: number, card: number, playerId: number, figure: ClaimView['figure'], status: ClaimView['status']): ClaimView {
  return { id, card, player: playerId, figure, position: 3, status, correct: status !== 'rejected' };
}

async function displayApp(view: SessionView, speaker = new FakeSpeaker(), voice = new MemoryVoicePreference(false)) {
  const app = renderApp({ name: 'role', role: 'display', gameCode: 'ABC123' }, [DISPLAY], () => {}, speaker, voice);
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
    expect(screen.getByText('ABC123')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: m.invite_players_qr_label({ gameCode: 'ABC123' }) })).toBeInTheDocument();
  });

  it('lists the players with their cards and who is resting', async () => {
    await displayApp(displayView());
    const list = screen.getAllByRole('listitem').map((item) => item.textContent?.replace(/\s+/g, ' ').trim());
    expect(list).toEqual([
      `Ana ${m.display_player_cards({ count: 2 })}`,
      `Luis ${m.display_player_cards({ count: 1 })}`,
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

  it('ranks the players for the line, leaving out those resting', async () => {
    await displayApp(
      drawing([
        player(1, 'Ana', { progress: { line: 40, bingo: 20 } }),
        player(2, 'Luis', { progress: { line: 80, bingo: 10 } }),
        { ...RAQUEL, progress: { line: 100, bingo: 50 } },
      ]),
    );
    expect(standings()).toHaveAccessibleName(m.display_standings_label({ figure: m.figure_line() }));
    expect(standingNames()).toEqual(['Luis', 'Ana']);
    expect(within(row('Luis')!).getByText('80%')).toBeInTheDocument();
  });

  it('ranks for the bingo once the line is won', async () => {
    await displayApp(
      drawing(
        [player(1, 'Ana', { progress: { line: 100, bingo: 60 } }), player(2, 'Luis', { progress: { line: 80, bingo: 30 } })],
        { lineOpen: false },
      ),
    );
    expect(standings()).toHaveAccessibleName(m.display_standings_label({ figure: m.figure_bingo() }));
    expect(standingNames()).toEqual(['Ana', 'Luis']);
    expect(within(row('Ana')!).getByText('60%')).toBeInTheDocument();
  });

  describe('when the order changes', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('marks who climbs and who drops for a while', async () => {
      const app = await displayApp(
        drawing([player(1, 'Ana', { progress: { line: 60, bingo: 0 } }), player(2, 'Luis', { progress: { line: 20, bingo: 0 } })]),
      );
      await update(
        app,
        drawing([player(1, 'Ana', { progress: { line: 60, bingo: 0 } }), player(2, 'Luis', { progress: { line: 80, bingo: 0 } })]),
      );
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
    expect(announcement).toHaveTextContent(m.display_claims_line({ nickname: 'Luis' }));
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
      expect(screen.getByText(m.display_rejected_line({ nickname: 'Luis' }))).toBeInTheDocument();

      await act(() => vi.advanceTimersByTime(6000));
      expect(screen.queryByText(m.display_rejected_line({ nickname: 'Luis' }))).not.toBeInTheDocument();
    });
  });
});

describe('display when the game is finished', () => {
  const finished = (payouts: { card: number; player: number; figure: 'line' | 'bingo' }[]) =>
    displayView({
      public: { players: [ANA, LUIS] },
      game: {
        phase: 'finished',
        drawn: [2, 13, 23, 45, 71, 6, 18, 34, 58, 80, 8, 27, 49, 64, 87],
        lineOpen: false,
        bingoOpen: false,
        winningCards: [freeCard(21, CARD_A_ROWS), freeCard(22, CARD_B_ROWS)],
        settlement: {
          poolCents: 300,
          hostShareCents: 30,
          payouts: payouts.map((payout) => ({ ...payout, amountCents: payout.figure === 'line' ? 60 : 210 })),
        },
      },
    });

  it('shows each winning card with its drawn numbers marked', async () => {
    await displayApp(finished([{ card: 22, player: 2, figure: 'line' }, { card: 21, player: 1, figure: 'bingo' }]));
    expect(winnerCard('Ana', 21)?.querySelectorAll('.cell.marked')).toHaveLength(15);
    expect(winnerCard('Luis', 22)?.querySelectorAll('.cell.marked')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: m.settlement_title({ number: 1 }) })).toBeInTheDocument();
  });

  it('follows a correction of the winners', async () => {
    const app = await displayApp(finished([{ card: 21, player: 1, figure: 'bingo' }]));
    await update(app, finished([{ card: 22, player: 2, figure: 'bingo' }]));
    expect(winnerCard('Luis', 22)).toBeInTheDocument();
    expect(winnerCard('Ana', 21)).not.toBeInTheDocument();
  });
});

describe('display voice', () => {
  it('can be turned on and confirms it out loud', async () => {
    const user = userEvent.setup();
    const speaker = new FakeSpeaker();
    const voice = new MemoryVoicePreference(false);
    await displayApp(displayView(), speaker, voice);
    await user.click(screen.getByRole('button', { name: m.voice_on_button() }));
    expect(speaker.spoken).toEqual([{ text: m.voice_ready(), lang: 'es-ES' }]);
    expect(voice.on).toBe(true);
    expect(screen.getByRole('button', { name: m.voice_off_button() })).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls new balls while it is on', async () => {
    const speaker = new FakeSpeaker();
    const app = await displayApp(drawing([ANA, LUIS]), speaker, new MemoryVoicePreference(true));
    await update(app, drawing([ANA, LUIS], { drawn: [2, 23, 45, 7] }));
    expect(speaker.spoken.at(-1)).toEqual({ text: '7', lang: 'es-ES' });
  });

  it('says out loud that a rejected claim was not correct', async () => {
    const speaker = new FakeSpeaker();
    const app = await displayApp(
      drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 22, 2, 'bingo', 'pending')], lineOpen: false }),
      speaker,
      new MemoryVoicePreference(true),
    );
    await update(app, drawing([ANA, LUIS], { phase: 'paused', claims: [claim(1, 22, 2, 'bingo', 'rejected')], lineOpen: false }));
    expect(speaker.spoken.at(-1)).toEqual({ text: m.call_rejected_bingo({ nickname: 'Luis' }), lang: 'es-ES' });
  });

  it('asks for a tap when the browser needs one first', async () => {
    const user = userEvent.setup();
    const speaker = new FakeSpeaker(true, false);
    await displayApp(displayView(), speaker, new MemoryVoicePreference(true));
    const activate = screen.getByRole('button', { name: m.voice_activate_button() });
    speaker.activated = true;
    await user.click(activate);
    expect(screen.getByRole('button', { name: m.voice_off_button() })).toBeInTheDocument();
  });

  it('says when the device cannot speak', async () => {
    await displayApp(displayView(), new FakeSpeaker(false));
    expect(screen.getByText(m.voice_unavailable())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.voice_on_button() })).not.toBeInTheDocument();
  });
});
