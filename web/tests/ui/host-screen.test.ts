import { act, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { Command } from '../../src/lib/protocol/Command';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { renderApp } from '../support/app';
import { access } from '../support/fakes';
import { CARMEN, DIEGO, PAPER_ROWS, held, hostView, layoutOf } from '../support/host-view';

const HOST = access({ gameCode: 'ABC123', role: 'host', token: 'host-token', player: null });

async function hostApp(view: SessionView, tab?: string) {
  const app = renderApp({ name: 'role', role: 'host', gameCode: 'ABC123', ...(tab ? { tab } : {}) }, [HOST]);
  await act(() => {
    app.transport.latest.open();
    app.transport.latest.receive({ type: 'snapshot', view });
  });
  return app;
}

type App = Awaited<ReturnType<typeof hostApp>>;

function sentCommands(app: App): { requestId: number; command: Command }[] {
  return app.transport.latest.sent.flatMap((message) => (message.type === 'command' ? [message] : []));
}

function lastCommand(app: App) {
  const command = sentCommands(app).at(-1);
  if (!command) {
    throw new Error('no command was sent');
  }
  return command;
}

async function accept(app: App) {
  await act(() => app.transport.latest.receive({ type: 'accepted', requestId: lastCommand(app).requestId }));
}

async function reject(app: App, code: 'no_cards_sold') {
  await act(() =>
    app.transport.latest.receive({ type: 'rejected', requestId: lastCommand(app).requestId, code, message: code }),
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const tab = (name: string) => screen.getByRole('tab', { name });

const LINE_CLAIMS: ClaimView[] = [
  { id: 1, card: 11, player: 1, figure: 'line', position: 5, status: 'pending', correct: true },
  { id: 2, card: 61, player: 2, figure: 'line', position: 5, status: 'pending', correct: true },
];

describe('host screen', () => {
  it('offers starting the game during card selection', async () => {
    await hostApp(hostView());
    expect(button(m.start_drawing_button())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.draw_ball_button() })).not.toBeInTheDocument();
    expect(tab(m.host_tab_game())).toHaveAttribute('aria-selected', 'true');
  });

  it('offers drawing and pausing while drawing', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));
    expect(button(m.draw_ball_button())).toBeInTheDocument();
    expect(button(m.pause_button())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.start_drawing_button() })).not.toBeInTheDocument();
  });

  it('keeps the draw button busy until the server answers', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));
    await user.click(button(m.draw_ball_button()));
    expect(lastCommand(app).command).toEqual({ type: 'drawBall' });
    expect(button(m.draw_ball_button())).toHaveAttribute('aria-busy', 'true');
    await accept(app);
    expect(button(m.draw_ball_button())).not.toHaveAttribute('aria-busy', 'true');
  });

  it('shows a rejected command next to its control', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.start_drawing_button()));
    await reject(app, 'no_cards_sold');
    expect(screen.getByText(m.error_no_cards_sold())).toBeInTheDocument();
  });

  it('keeps the section in the address', async () => {
    const user = userEvent.setup();
    await hostApp(hostView());
    await user.click(tab(m.host_tab_players()));
    expect(window.location.hash).toBe('#/host/ABC123?tab=players');
    expect(screen.getByRole('heading', { name: m.players_title({ count: 2 }) })).toBeInTheDocument();
  });

  it('announces a pending claim on every section and pauses with one tap', async () => {
    const user = userEvent.setup();
    const app = await hostApp(
      hostView({ game: { phase: 'drawing', drawn: [3, 25, 41, 60, 88], claims: [LINE_CLAIMS[1]!] } }),
      'players',
    );
    const banner = screen.getByRole('region', { name: m.claims_banner_label() });
    expect(
      within(banner).getByText(m.claim_announcement({ nickname: 'Carmen', figure: m.figure_line(), position: 5 })),
    ).toBeInTheDocument();
    await user.click(within(banner).getByRole('button', { name: m.pause_and_review_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'pause' });
  });

  it('preselects the suggested winners and resolves with them', async () => {
    const user = userEvent.setup();
    const app = await hostApp(
      hostView({
        game: { phase: 'paused', drawn: [3, 25, 41, 60, 88], claims: LINE_CLAIMS },
        host: { suggestedLine: [2] },
      }),
    );
    const diego = screen.getByRole('checkbox', { name: new RegExp(m.claim_choice({ nickname: 'Diego', card: 11, position: 5 })) });
    const carmen = screen.getByRole('checkbox', { name: new RegExp(m.claim_choice({ nickname: 'Carmen', card: 61, position: 5 })) });
    expect(diego).not.toBeChecked();
    expect(carmen).toBeChecked();
    await user.click(diego);
    await user.click(button(m.resolve_button({ figure: m.figure_line() })));
    expect(lastCommand(app).command).toEqual({ type: 'resolve', figure: 'line', claims: [2, 1] });
  });

  it('shows the verdict of each waiting claim in the banner', async () => {
    const wrong: ClaimView = { ...LINE_CLAIMS[0]!, correct: false };
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [3, 25], claims: [wrong, LINE_CLAIMS[1]!] } }));
    const banner = screen.getByRole('region', { name: m.claims_banner_label() });
    expect(within(banner).getByText(m.claim_verdict_incorrect())).toBeInTheDocument();
    expect(within(banner).getByText(m.claim_verdict_correct())).toBeInTheDocument();
  });

  it('lets the host only discard an incorrect claim', async () => {
    const user = userEvent.setup();
    const wrong: ClaimView = { ...LINE_CLAIMS[0]!, correct: false };
    const app = await hostApp(hostView({ game: { phase: 'paused', drawn: [3, 25], claims: [wrong] } }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByText(m.claim_cannot_win())).toBeInTheDocument();
    expect(button(m.resolve_button({ figure: m.figure_line() }))).toBeDisabled();
    await user.click(button(m.discard_claim_button()));
    expect(lastCommand(app).command).toEqual({ type: 'rejectClaim', claim: 1 });
  });

  it('claims bingo for a paper card and shows its verdict', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase: 'paused', drawn: [3, 25], lineOpen: false } }), 'players');
    await user.click(screen.getByRole('button', { name: /Carmen/ }));
    expect(screen.queryByRole('button', { name: m.claim_line_for_card() })).not.toBeInTheDocument();
    await user.click(button(m.claim_bingo_for_card()));
    expect(lastCommand(app).command).toEqual({ type: 'claim', card: 61, figure: 'bingo' });
    await act(() =>
      app.transport.latest.receive({
        type: 'event',
        event: {
          type: 'claimSubmitted',
          claim: { id: 9, card: 61, player: 2, figure: 'bingo', position: 2, status: 'pending', correct: false },
        },
      }),
    );
    await accept(app);
    const outcome = await screen.findByText(m.claim_recorded(), { exact: false });
    expect(within(outcome).getByText(m.claim_verdict_incorrect())).toBeInTheDocument();
  });

  it('registers a paper card typed row by row', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ host: { heldCards: [held(1, 11, PAPER_ROWS, false)] } }), 'players');
    await user.click(screen.getByRole('button', { name: /Carmen/ }));
    await user.click(button(m.register_paper_card_button()));
    const cells = Array.from({ length: 15 }, (_, index) =>
      screen.getByLabelText(m.paper_card_cell({ row: Math.floor(index / 5) + 1, entry: (index % 5) + 1 })),
    );
    await user.type(cells[0]!, '95');
    expect(screen.getByText(m.paper_problem_out_of_range({ row: 1, number: '95' }))).toBeInTheDocument();
    expect(cells[1]).toHaveFocus();

    for (const [index, number] of (PAPER_ROWS.flat() as number[]).entries()) {
      await user.clear(cells[index]!);
      await user.type(cells[index]!, String(number));
    }
    await user.click(button(m.register_card_button()));
    expect(lastCommand(app).command).toEqual({ type: 'registerPhysicalCard', player: 2, layout: layoutOf(PAPER_ROWS) });
  });

  it('shows a link code as text and as a QR code with the join link', async () => {
    await hostApp(hostView({ host: { linkCodes: [{ player: 2, code: 'X7K9P2QA' }] } }), 'players');
    await userEvent.setup().click(screen.getByRole('button', { name: /Carmen/ }));
    expect(screen.getByRole('img', { name: m.link_code_qr_label({ nickname: 'Carmen' }) })).toBeInTheDocument();
    expect(screen.getByText(m.link_code_text({ gameCode: 'ABC123', code: 'X7K9P2QA' }))).toBeInTheDocument();
  });

  it('hides the host code until asked and confirms before regenerating it', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView(), 'access');
    expect(screen.queryByText('HOSTCODE')).not.toBeInTheDocument();
    await user.click(button(m.show_host_code_button()));
    expect(screen.getByText('HOSTCODE')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: m.host_access_qr_label() })).toBeInTheDocument();

    await user.click(button(m.regenerate_host_code_button()));
    expect(sentCommands(app)).toEqual([]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(m.regenerate_host_code_confirm_text())).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: m.regenerate_host_code_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'regenerateHostCode' });
  });

  it('shows the settlement of a finished game', async () => {
    await hostApp(
      hostView({
        game: {
          phase: 'finished',
          prizePoolCents: 2000,
          lineOpen: false,
          bingoOpen: false,
          settlement: {
            poolCents: 2000,
            hostShareCents: 200,
            payouts: [
              { card: 11, player: 1, figure: 'line', amountCents: 400 },
              { card: 61, player: 2, figure: 'bingo', amountCents: 1400 },
            ],
          },
        },
        public: { players: [DIEGO, CARMEN] },
      }),
      'results',
    );
    expect(screen.getByRole('heading', { name: m.settlement_title({ number: 1 }) })).toBeInTheDocument();
    expect(screen.getByText(/Diego/)).toBeInTheDocument();
    expect(screen.getByText(/Carmen/)).toBeInTheDocument();
  });
});

describe('host settings feedback', () => {
  const toast = () => screen.getAllByRole('status').find((slot) => slot.querySelector('.toast'));

  it('confirms added series in a floating notice', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.add_series_button()));
    expect(lastCommand(app).command).toEqual({ type: 'addSeries', count: 1 });
    await accept(app);
    expect(toast()).toHaveTextContent(m.series_added({ cards: 6 }));
  });

  it('confirms saved settings and closes the notice on tap', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.save_settings_button()));
    await accept(app);
    expect(toast()).toHaveTextContent(m.settings_saved());
    await user.click(button(m.settings_saved()));
    expect(toast()).toBeUndefined();
  });
});

describe('secret join links', () => {
  it('join as host controller with the host code and leave no trace of it', async () => {
    const app = renderApp({ name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null, hostCode: 'HOSTCODE' });
    const length = window.history.length;
    await waitFor(() => expect(window.location.hash).toBe('#/host/ABC123'));
    expect(app.api.joined).toEqual([
      { code: 'ABC123', role: 'host', nickname: null, hostCode: 'HOSTCODE', linkCode: null },
    ]);
    expect(window.history.length).toBe(length);
  });

  it('keep the form with the codes when a host link fails', async () => {
    const app = renderApp(
      { name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null, hostCode: 'HOSTCODE' },
      [],
      (api) => (api.failure = new Error('offline')),
    );
    await waitFor(() => expect(app.api.joined).toHaveLength(1));
    expect(screen.getByLabelText(m.field_game_code())).toHaveValue('ABC123');
    expect(screen.getByLabelText(m.field_host_code())).toHaveValue('HOSTCODE');
    expect(await screen.findByText(m.error_connection())).toBeInTheDocument();
  });
});
