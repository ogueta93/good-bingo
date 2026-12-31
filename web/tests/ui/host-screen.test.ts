import { act, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CardRecognizer } from '../../src/application/ports';
import type { CellReading } from '../../src/domain/card-reading';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { Command } from '../../src/lib/protocol/Command';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { formatMoney } from '../../src/ui/i18n/format';
import PrizeCounters from '../../src/ui/screens/shared/PrizeCounters.svelte';
import { currentAddress, renderApp } from '../support/app';
import { access } from '../support/fakes';
import { numberDraws, playerStats, sessionStats } from '../support/stats';
import { CARMEN, DIEGO, PAPER_ROWS, held, hostView, layoutOf } from '../support/host-view';

const HOST = access({ gameCode: 'ABC123', role: 'host', token: 'host-token', player: null });

async function hostApp(view: SessionView, tab?: string, recognizer?: CardRecognizer) {
  const app = renderApp(
    { name: 'role', role: 'host', gameCode: 'ABC123', ...(tab ? { tab } : {}) },
    [HOST],
    undefined,
    undefined,
    undefined,
    recognizer ? { recognizer } : {},
  );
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
  { id: 1, card: 11, player: 1, figure: 'line', position: 5, status: 'pending', correct: true, marks: [] },
  { id: 2, card: 61, player: 2, figure: 'line', position: 5, status: 'pending', correct: true, marks: [] },
];

describe('host screen', () => {
  it('offers starting the game during card selection', async () => {
    await hostApp(hostView());
    expect(button(m.start_drawing_button())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.draw_ball_button() })).not.toBeInTheDocument();
    expect(tab(m.host_tab_game())).toHaveAttribute('aria-selected', 'true');
  });

  it('offers drawing, and pausing only with automatic drawing on', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));
    expect(button(m.draw_ball_button())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.pause_button() })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.start_drawing_button() })).not.toBeInTheDocument();
  });

  it.each(['cardSelection', 'drawing', 'finished'] as const)('hides the players\' game box while %s', async (phase) => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase } }));
    expect(button(m.player_stage_switch())).toHaveAttribute('aria-pressed', 'true');
    await user.click(button(m.player_stage_switch()));
    expect(lastCommand(app).command).toEqual({ type: 'setPlayerStage', visible: false });
    expect(button(m.player_stage_switch())).toBeDisabled();
    await accept(app);
    expect(await screen.findByText(m.player_stage_hidden())).toBeInTheDocument();
  });

  it('follows the switch moved from another host controller', async () => {
    const app = await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'playerStageChanged', visible: false } }));
    expect(button(m.player_stage_switch())).toHaveAttribute('aria-pressed', 'false');
    expect(button(m.stage_view_drum())).toBeInTheDocument();
  });

  it('says why the switch was refused', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.player_stage_switch()));
    await reject(app, 'no_cards_sold');
    expect(await screen.findByText(m.error_no_cards_sold())).toBeInTheDocument();
    expect(button(m.player_stage_switch())).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers no switch once the session is closed', async () => {
    await hostApp(hostView({ public: { closed: true } }));
    expect(screen.queryByRole('button', { name: m.player_stage_switch() })).not.toBeInTheDocument();
  });

  it('offers pausing while automatic drawing is on', async () => {
    await hostApp(
      hostView({
        game: { phase: 'drawing', drawn: [42] },
        public: { autoDraw: { intervalSeconds: 8, nextDrawAt: null } },
      }),
    );
    expect(button(m.pause_button())).toBeInTheDocument();
  });

  it('does not offer drawing while a claim waits', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [3, 25, 41, 60, 88], claims: [LINE_CLAIMS[1]!] } }));
    expect(screen.queryByRole('button', { name: m.draw_ball_button() })).not.toBeInTheDocument();
    expect(screen.getByText(m.claims_block_draw_notice())).toBeInTheDocument();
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
    const app = await hostApp(hostView({ public: { players: [{ ...DIEGO, paid: true }, CARMEN] } }));
    await user.click(button(m.start_drawing_button()));
    await reject(app, 'no_cards_sold');
    expect(screen.getByText(m.error_no_cards_sold())).toBeInTheDocument();
  });

  it('keeps the section in the address', async () => {
    const user = userEvent.setup();
    await hostApp(hostView());
    await user.click(tab(m.host_tab_players()));
    expect(currentAddress()).toBe('/host/ABC123?tab=players');
    expect(screen.getByRole('heading', { name: m.players_title({ count: 2 }) })).toBeInTheDocument();
  });

  it('announces a pending claim on every section and opens the review with one tap', async () => {
    const user = userEvent.setup();
    const app = await hostApp(
      hostView({ game: { phase: 'drawing', drawn: [3, 25, 41, 60, 88], claims: [LINE_CLAIMS[1]!] } }),
      'players',
    );
    const banner = screen.getByRole('region', { name: m.claims_banner_label() });
    expect(
      within(banner).getByText(m.claim_announcement({ nickname: 'Carmen', figure: m.figure_line(), position: 5 })),
    ).toBeInTheDocument();
    await user.click(within(banner).getByRole('button', { name: m.review_claims_button() }));
    const dialog = screen.getByRole('dialog', { name: m.arbitration_title() });
    expect(within(dialog).getByText(m.claim_choice({ nickname: 'Carmen', card: 61, position: 5 }))).toBeInTheDocument();
    expect(sentCommands(app)).toEqual([]);
  });

  it('preselects the suggested winners and resolves with them', async () => {
    const user = userEvent.setup();
    const app = await hostApp(
      hostView({
        game: { phase: 'paused', drawn: [3, 25, 41, 60, 88], claims: LINE_CLAIMS },
        host: { suggestedLine: [2] },
      }),
    );
    await user.click(button(m.review_claims_button()));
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
    await user.click(button(m.review_claims_button()));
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
          claim: { id: 9, card: 61, player: 2, figure: 'bingo', position: 2, status: 'pending', correct: false, marks: [] },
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
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Carmen/ }));
    await user.click(button(m.show_link_code_button()));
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
            carryOverCents: 0,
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

  it('confirms added series inside the settings', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.settings_button()));
    await user.click(button(m.add_series_button()));
    expect(lastCommand(app).command).toEqual({ type: 'addSeries', count: 1 });
    await accept(app);
    expect(within(screen.getByRole('dialog')).getByText(m.series_added({ cards: 6 }))).toBeInTheDocument();
  });

  it('confirms saved settings and closes the notice on tap', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.settings_button()));
    await user.click(button(m.save_settings_button()));
    await accept(app);
    expect(toast()).toHaveTextContent(m.settings_saved());
    await user.click(button(m.settings_saved()));
    expect(toast()).toBeUndefined();
  });
});

describe('reopening the settings', () => {
  const price = () => screen.getByLabelText<HTMLInputElement>(m.field_price());

  it('forgets what was not saved', async () => {
    const user = userEvent.setup();
    await hostApp(hostView());
    await user.click(button(m.settings_button()));
    const saved = price().value;
    await user.clear(price());
    await user.type(price(), '9.99');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: m.close_button() }));
    await user.click(button(m.settings_button()));
    expect(price()).toHaveValue(saved);
  });

  it('shows what another host changed meanwhile', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    const config = { ...hostView().public.config, priceCents: 777, linePercentage: 35 };
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'configurationChanged', config } }));
    await user.click(button(m.settings_button()));
    await user.click(button(m.save_settings_button()));
    expect(lastCommand(app).command).toMatchObject({ type: 'changeConfiguration', priceCents: 777, linePercentage: 35 });
  });
});

describe('secret join links', () => {
  it('join as host controller with the host code and leave no trace of it', async () => {
    const app = renderApp({ name: 'join', gameCode: 'ABC123', role: 'host', linkCode: null, hostCode: 'HOSTCODE' });
    const length = window.history.length;
    await waitFor(() => expect(currentAddress()).toBe('/host/ABC123'));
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

describe('host payments', () => {
  const rowOf = (nickname: string) => {
    const payments = screen.getByRole('region', { name: m.payments_title() });
    const row = within(payments)
      .getAllByRole('listitem')
      .find((item) => item.textContent?.includes(nickname));
    if (!row) throw new Error(`no payment row for ${nickname}`);
    return row;
  };

  it('keeps the drawing from starting until a player has paid', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    expect(button(m.start_drawing_button())).toBeDisabled();
    expect(screen.getByText(m.start_needs_payment())).toBeInTheDocument();

    await user.click(within(rowOf('Diego')).getByRole('button', { name: m.mark_paid_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'setPaid', player: 1, paid: true });
    await accept(app);
    await act(() =>
      app.transport.latest.receive({ type: 'event', event: { type: 'playerPaidChanged', player: 1, paid: true } }),
    );

    expect(button(m.start_drawing_button())).toBeEnabled();
    expect(screen.queryByText(m.start_needs_payment())).not.toBeInTheDocument();
    expect(within(rowOf('Diego')).getByRole('button', { name: new RegExp(m.paid_badge()) })).toBeInTheDocument();
  });

  it('undoes a payment from the paid button', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ public: { players: [{ ...DIEGO, paid: true }, CARMEN] } }));
    await user.click(within(rowOf('Diego')).getByRole('button', { name: new RegExp(m.paid_badge()) }));
    expect(lastCommand(app).command).toEqual({ type: 'setPaid', player: 1, paid: false });
  });
});

describe('host prize settings', () => {
  it('saves the rounding with the other settings', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.settings_button()));
    const rounding = screen.getByRole('checkbox', { name: m.field_rounding() });
    expect(rounding).not.toBeChecked();
    await user.click(rounding);
    await user.click(button(m.save_settings_button()));
    expect(lastCommand(app).command).toEqual({
      type: 'changeConfiguration',
      priceCents: 100,
      linePercentage: 20,
      bingoPercentage: 70,
      currency: 'eur',
      rounding: true,
    });
  });

  it('sets the extra pot for this game from the settings', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { extraPotCents: 150 } }));
    await user.click(button(m.settings_button()));
    const field = screen.getByLabelText(m.field_extra_pot());
    expect(field).toHaveValue('1,50');
    await user.clear(field);
    await user.type(field, '2,35');
    await user.click(button(m.save_extra_pot_button()));
    expect(lastCommand(app).command).toEqual({ type: 'setExtraPot', amountCents: 235 });
    await accept(app);
    expect(screen.getByText(m.extra_pot_saved())).toBeInTheDocument();
  });

  it('shows the current extra pot each time the settings open', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView());
    await user.click(button(m.settings_button()));
    expect(screen.getByLabelText(m.field_extra_pot())).toHaveValue('0,00');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: m.close_button() }));

    await act(() =>
      app.transport.latest.receive({ type: 'event', event: { type: 'extraPotChanged', amountCents: 150 } }),
    );
    await user.click(button(m.settings_button()));
    expect(screen.getByLabelText(m.field_extra_pot())).toHaveValue('1,50');
  });

  it('shows the extra pot beside the pool during card selection', async () => {
    await hostApp(hostView({ game: { extraPotCents: 150 } }));
    const badge = m.extra_pot_badge({ amount: formatMoney(150, 'es') }).replace(/\s+/g, ' ');
    expect(screen.getByText(badge)).toBeInTheDocument();
  });

  it('offers no settings nor extra pot once the drawing starts', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [5], extraPotCents: 150 } }));
    expect(screen.queryByRole('button', { name: m.settings_button() })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(m.field_extra_pot())).not.toBeInTheDocument();
  });
});

describe('claimed line prize', () => {
  const claimedLabel = () => screen.queryByText(new RegExp(m.hud_line_claimed()));
  const WON_LINE: ClaimView = { ...LINE_CLAIMS[0]!, status: 'won' };

  it('marks the line as claimed on the strip once a line claim is won', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [3, 25, 41, 60, 88], lineOpen: false, claims: [WON_LINE] } }));
    expect(claimedLabel()).toBeInTheDocument();
  });

  it('does not mark the line while it is only pending', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: [3, 25, 41, 60, 88], claims: [LINE_CLAIMS[0]!] } }));
    expect(claimedLabel()).not.toBeInTheDocument();
  });

  it('does not mark the line closed by a bingo without a line winner', async () => {
    await hostApp(
      hostView({
        game: {
          phase: 'finished',
          lineOpen: false,
          bingoOpen: false,
          settlement: {
            poolCents: 1000,
            hostShareCents: 100,
            carryOverCents: 0,
            payouts: [{ card: 61, player: 2, figure: 'bingo', amountCents: 700 }],
          },
        },
      }),
    );
    expect(claimedLabel()).not.toBeInTheDocument();
  });

  it('marks the line claimed by a line payout in the settlement', async () => {
    await hostApp(
      hostView({
        game: {
          phase: 'finished',
          lineOpen: false,
          bingoOpen: false,
          settlement: {
            poolCents: 1000,
            hostShareCents: 100,
            carryOverCents: 0,
            payouts: [
              { card: 11, player: 1, figure: 'line', amountCents: 200 },
              { card: 61, player: 2, figure: 'bingo', amountCents: 700 },
            ],
          },
        },
      }),
    );
    expect(claimedLabel()).toBeInTheDocument();
  });

  it('stamps the line prize counter as claimed', () => {
    const won = hostView({ game: { phase: 'drawing', lineOpen: false, claims: [WON_LINE] } });
    const { unmount } = render(PrizeCounters, { view: won });
    expect(screen.getByText(m.hud_line_claimed())).toBeInTheDocument();
    unmount();

    const closedByBingo = hostView({ game: { phase: 'drawing', lineOpen: false, bingoOpen: false } });
    render(PrizeCounters, { view: closedByBingo });
    expect(screen.queryByText(m.hud_line_claimed())).not.toBeInTheDocument();
  });
});

describe('aborting the game', () => {
  it('is offered only while the game is in play', async () => {
    await hostApp(hostView());
    expect(screen.queryByRole('button', { name: m.abort_game_button() })).not.toBeInTheDocument();
  });

  it('asks for confirmation before aborting', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase: 'paused', drawn: [42] } }));

    await user.click(button(m.abort_game_button()));
    const dialog = screen.getByRole('dialog', { name: m.abort_game_confirm_title({ number: 1 }) });
    expect(sentCommands(app)).toEqual([]);

    await user.click(within(dialog).getByRole('button', { name: m.abort_game_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'abortGame' });
  });

  it('sends nothing when the host changes their mind', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));

    await user.click(button(m.abort_game_button()));
    const dialog = screen.getByRole('dialog', { name: m.abort_game_confirm_title({ number: 1 }) });
    await user.click(within(dialog).getByRole('button', { name: m.cancel_button() }));

    expect(sentCommands(app)).toEqual([]);
  });
});

describe('closing the session', () => {
  const AFTER_A_GAME = hostView({ game: { phase: 'finished' }, public: { stats: sessionStats({ gamesPlayed: 1 }) } });

  it('offers only the plain close before a game has finished', async () => {
    await hostApp(hostView());
    expect(button(m.close_session_button())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.close_with_gala_button() })).not.toBeInTheDocument();
  });

  it('starts the gala only after confirming it', async () => {
    const user = userEvent.setup();
    const app = await hostApp(AFTER_A_GAME);

    await user.click(button(m.close_with_gala_button()));
    const dialog = screen.getByRole('dialog', { name: m.close_with_gala_confirm_title() });
    expect(within(dialog).getByText(m.close_with_gala_confirm_text())).toBeInTheDocument();
    expect(sentCommands(app)).toEqual([]);

    await user.click(within(dialog).getByRole('button', { name: m.close_with_gala_confirm_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'closeSessionWithGala' });
  });

  it('closes without the gala from the plain close', async () => {
    const user = userEvent.setup();
    const app = await hostApp(AFTER_A_GAME);

    await user.click(button(m.close_session_button()));
    const dialog = screen.getByRole('dialog', { name: m.close_session_confirm_title() });
    await user.click(within(dialog).getByRole('button', { name: m.close_session_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'closeSession' });
  });

  it('sends nothing when the host cancels the gala', async () => {
    const user = userEvent.setup();
    const app = await hostApp(AFTER_A_GAME);

    await user.click(button(m.close_with_gala_button()));
    const dialog = screen.getByRole('dialog', { name: m.close_with_gala_confirm_title() });
    await user.click(within(dialog).getByRole('button', { name: m.cancel_button() }));
    expect(sentCommands(app)).toEqual([]);
  });
});

describe('unclaimed complete cards', () => {
  const PAID = [{ ...DIEGO, paid: true }, { ...CARMEN, paid: true }];
  const FIRST_PAPER_ROW = [3, 25, 41, 60, 88];

  it('raise the banner although nobody claimed', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: FIRST_PAPER_ROW }, public: { players: PAID } }), 'players');

    const banner = screen.getByRole('region', { name: m.claims_banner_label() });
    expect(
      within(banner).getByText(m.claim_candidate({ nickname: 'Carmen', figure: m.figure_line(), card: 61 })),
    ).toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: m.review_claims_button() })).toBeInTheDocument();
  });

  it('let the host claim on the player behalf from the review', async () => {
    const user = userEvent.setup();
    const app = await hostApp(hostView({ game: { phase: 'drawing', drawn: FIRST_PAPER_ROW }, public: { players: PAID } }));

    await user.click(button(m.review_claims_button()));
    const dialog = screen.getByRole('dialog', { name: m.arbitration_title() });
    expect(within(dialog).getByText(m.unclaimed_title({ figure: m.figure_line() }))).toBeInTheDocument();
    expect(within(dialog).getByText(m.candidate_choice({ nickname: 'Carmen', card: 61 }))).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: m.claim_for_them_button() }));
    expect(lastCommand(app).command).toEqual({ type: 'claim', card: 61, figure: 'line' });
  });

  it('stay hidden while nobody has paid', async () => {
    await hostApp(hostView({ game: { phase: 'drawing', drawn: FIRST_PAPER_ROW } }));

    expect(screen.queryByRole('region', { name: m.claims_banner_label() })).not.toBeInTheDocument();
  });
});

describe('scanning a paper card', () => {
  const PICTURE = { width: 900, height: 300, close: () => {} } as ImageBitmap;
  const LOW_CONFIDENCE = 12;

  function readingsOf(card: (number | null)[][]): CellReading[][] {
    return card.map((row) =>
      row.map((number): CellReading => {
        if (number === null) {
          return { kind: 'blank' };
        }
        return { kind: 'number', value: number, confidence: number === LOW_CONFIDENCE ? 30 : 95 };
      }),
    );
  }

  function withoutFortySeven(): (number | null)[][] {
    return layoutOf(PAPER_ROWS).map((row) => row.map((number) => (number === 47 ? null : number)));
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function openScanner(recognizer: CardRecognizer) {
    const user = userEvent.setup();
    vi.stubGlobal('createImageBitmap', vi.fn(async () => PICTURE));
    const app = await hostApp(hostView({ host: { heldCards: [held(1, 11, PAPER_ROWS, false)] } }), 'players', recognizer);
    await user.click(screen.getByRole('button', { name: /Carmen/ }));
    await user.click(button(m.register_paper_card_button()));
    await user.click(button(m.scan_card_button()));
    return { app, user };
  }

  async function scanPhoto(user: ReturnType<typeof userEvent.setup>) {
    const scanner = screen.getByRole('dialog', { name: m.scanner_title({ nickname: 'Carmen' }) });
    const input = scanner.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, new File(['card'], 'card.jpg', { type: 'image/jpeg' }));
    await user.click(await within(scanner).findByRole('button', { name: m.scanner_read_button() }));
  }

  const cell = (position: number) =>
    screen.getByLabelText(m.paper_card_cell({ row: Math.floor(position / 5) + 1, entry: (position % 5) + 1 }));

  it('offers choosing a photo when there is no camera', async () => {
    await openScanner({ read: () => Promise.reject(new Error('unused')) });

    const scanner = screen.getByRole('dialog', { name: m.scanner_title({ nickname: 'Carmen' }) });
    expect(within(scanner).getByText(m.scanner_camera_unavailable())).toBeInTheDocument();
    expect(within(scanner).getByRole('button', { name: m.scanner_photo_button() })).toBeInTheDocument();
    expect(within(scanner).queryByRole('button', { name: m.scanner_capture_button() })).not.toBeInTheDocument();
  });

  it('fills the form with the numbers read and highlights those to check', async () => {
    const { app, user } = await openScanner({ read: async () => readingsOf(withoutFortySeven()) });

    await scanPhoto(user);

    expect(await screen.findByText(m.paper_scan_to_check({ count: 2 }))).toBeInTheDocument();
    expect(PAPER_ROWS.flat().map((_, position) => (cell(position) as HTMLInputElement).value)).toEqual(
      ['3', '25', '41', '60', '88', '7', '12', '33', '54', '72', '19', '28', '66', '90', ''],
    );
    expect(cell(6)).toHaveClass('check');
    expect(cell(14)).toHaveClass('check');
    expect(cell(0)).not.toHaveClass('check');
    expect(sentCommands(app).filter(({ command }) => command.type === 'registerPhysicalCard')).toEqual([]);
  });

  it('stops highlighting a number once the host edits it and registers only on demand', async () => {
    const { app, user } = await openScanner({ read: async () => readingsOf(withoutFortySeven()) });
    await scanPhoto(user);

    await user.type(cell(14), '47');
    expect(cell(14)).not.toHaveClass('check');
    await user.clear(cell(6));
    await user.type(cell(6), '12');
    expect(cell(6)).not.toHaveClass('check');
    expect(sentCommands(app).filter(({ command }) => command.type === 'registerPhysicalCard')).toEqual([]);

    await user.click(button(m.register_card_button()));
    expect(lastCommand(app).command).toEqual({ type: 'registerPhysicalCard', player: 2, layout: layoutOf(PAPER_ROWS) });
  });

  it('says when a photo cannot be opened and lets the host choose another', async () => {
    const { user } = await openScanner({ read: async () => readingsOf(withoutFortySeven()) });
    const scanner = screen.getByRole('dialog', { name: m.scanner_title({ nickname: 'Carmen' }) });
    vi.mocked(createImageBitmap).mockRejectedValueOnce(new Error('unsupported'));
    await user.upload(
      scanner.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(['card'], 'card.jpg', { type: 'image/jpeg' }),
    );
    expect(await within(scanner).findByText(m.scanner_photo_unreadable())).toBeInTheDocument();
    expect(within(scanner).getByRole('button', { name: m.scanner_photo_button() })).toBeInTheDocument();

    await scanPhoto(user);
    expect(await screen.findByText(m.paper_scan_to_check({ count: 2 }))).toBeInTheDocument();
  });

  it('lets the host type the card when reading fails', async () => {
    const { user } = await openScanner({ read: () => Promise.reject(new Error('unreadable')) });

    await scanPhoto(user);

    expect(await screen.findByText(m.scanner_failed())).toBeInTheDocument();
    await user.click(button(m.scanner_type_button()));
    expect(cell(0)).toHaveValue('');
  });
});

describe('special number scenes on the host screen', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('never shows a scene', async () => {
    const app = await hostApp(hostView({ game: { phase: 'drawing', drawn: [42] } }));
    await act(() => app.transport.latest.receive({ type: 'snapshot', view: hostView({ game: { phase: 'drawing', drawn: [42, 22] } }) }));
    await act(() => vi.advanceTimersByTime(10_000));
    expect(document.querySelector('.special-scene')).toBeNull();
  });
});

describe('host session statistics', () => {
  const money = (cents: number) => formatMoney(cents, 'es').replace(/\s/g, ' ');
  const stats = sessionStats({
    gamesPlayed: 3,
    totalPoolsCents: 3600,
    totalPrizesCents: 3240,
    hostShareCents: 360,
    biggestPoolCents: 1400,
    averagePoolCents: 1200,
    fastestGame: { game: 1, balls: 48 },
    slowestGame: { game: 2, balls: 61 },
    averageLineBallsTenths: 195,
    averageBingoBallsTenths: 523,
    playerRanking: [
      playerStats({ player: 2, nickname: 'Carmen', gamesPlayed: 3, cardsPlayed: 6, totalSpentCents: 600, totalWonCents: 2400, netBalanceCents: 1800, linesWon: 1, bingosWon: 2 }),
      playerStats({ player: 1, nickname: 'Diego', left: true, gamesPlayed: 3, cardsPlayed: 3, totalSpentCents: 300, netBalanceCents: -300, position: 2 }),
    ],
    cardRanking: [
      { card: 61, gamesPlayed: 3, linesWon: 1, bingosWon: 2, totalWonCents: 2400 },
      { card: 11, gamesPlayed: 3, linesWon: 0, bingosWon: 0, totalWonCents: 0 },
    ],
    numberDraws: numberDraws({ 7: 3, 3: 2 }),
  });

  it('says there are no results before the first game', async () => {
    await hostApp(hostView(), 'results');
    expect(screen.getByText(m.no_results())).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: m.stats_ranking_title() })).toBeNull();
  });

  it('shows the game highlights', async () => {
    await hostApp(hostView({ public: { stats } }), 'results');
    expect(screen.getByText(m.stats_biggest_pool()).nextElementSibling).toHaveTextContent(money(1400));
    expect(screen.getByText(m.stats_average_pool()).nextElementSibling).toHaveTextContent(money(1200));
    expect(screen.getByText(m.stats_fastest_game()).nextElementSibling).toHaveTextContent(m.stats_game_balls({ game: 1, balls: 48 }));
    expect(screen.getByText(m.stats_slowest_game()).nextElementSibling).toHaveTextContent(m.stats_game_balls({ game: 2, balls: 61 }));
    expect(screen.getByText(m.stats_average_line_balls()).nextElementSibling).toHaveTextContent('19,5');
    expect(screen.getByText(m.stats_average_bingo_balls()).nextElementSibling).toHaveTextContent('52,3');
  });

  it('ranks the players with their figures, and players who left', async () => {
    await hostApp(hostView({ public: { stats } }), 'results');
    const rows = within(screen.getByRole('list', { name: m.stats_ranking_title() })).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Carmen');
    expect(rows[0]).toHaveTextContent(m.stats_cards_played({ cards: 6 }));
    expect(rows[0]).toHaveTextContent(m.stats_figures({ lines: 1, bingos: 2 }));
    expect(rows[1]).toHaveTextContent(m.player_left());
  });

  it('lists the awarded cards and the most and least drawn numbers', async () => {
    await hostApp(hostView({ public: { stats } }), 'results');
    const cards = within(screen.getByRole('list', { name: m.stats_cards_title() })).getAllByRole('listitem');
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveTextContent(m.stats_card({ card: 61 }));
    const most = within(screen.getByText(m.stats_most_drawn_list()).closest('figure')!).getAllByRole('listitem');
    expect(most).toHaveLength(5);
    expect(most[0]).toHaveTextContent(m.stats_draws({ count: 3 }));
    const least = within(screen.getByText(m.stats_least_drawn_list()).closest('figure')!).getAllByRole('listitem');
    expect(least[0]).toHaveTextContent(m.stats_draws({ count: 0 }));
  });
});
