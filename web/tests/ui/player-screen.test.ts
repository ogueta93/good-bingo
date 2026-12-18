import { act, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { Command } from '../../src/lib/protocol/Command';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { formatMoney } from '../../src/ui/i18n/format';
import { renderApp } from '../support/app';
import { access } from '../support/fakes';
import { CARMEN } from '../support/host-view';
import { ANA, CARD_A_ROWS, CARD_B_ROWS, freeCard, ownCard, playerView } from '../support/player-view';

const PLAYER = access({ gameCode: 'ABC123', role: 'player', token: 'ana-token', player: ANA.id });
const OTHER = access({ gameCode: 'ZZZ999', role: 'display', player: null });
const money = (cents: number) => formatMoney(cents, 'es');

async function playerApp(view: SessionView, tab?: string) {
  const app = renderApp({ name: 'role', role: 'player', gameCode: 'ABC123', ...(tab ? { tab } : {}) }, [PLAYER, OTHER]);
  await act(() => {
    app.transport.latest.open();
    app.transport.latest.receive({ type: 'snapshot', view });
  });
  return app;
}

type App = Awaited<ReturnType<typeof playerApp>>;

function sentCommands(app: App): { requestId: number; command: Command }[] {
  return app.transport.latest.sent.flatMap((message) => (message.type === 'command' ? [message] : []));
}

const commandsOf = (app: App) => sentCommands(app).map((message) => message.command);

async function acceptAll(app: App) {
  await act(() => {
    for (const { requestId } of sentCommands(app)) {
      app.transport.latest.receive({ type: 'accepted', requestId });
    }
  });
}

async function update(app: App, view: SessionView) {
  await act(() => app.transport.latest.receive({ type: 'snapshot', view }));
}

const hud = (label: string) =>
  screen.getByText(label).closest('.hud-counter')?.querySelector('.value')?.textContent?.trim();
const button = (name: string) => screen.getByRole('button', { name });
const card = (id: number) => screen.getByRole('article', { name: m.player_card_label({ card: id }) });
const cell = (cardId: number, number: number) =>
  within(card(cardId)).getByRole('button', { name: new RegExp(`^${number}(,|$)`) });

const FREE = [freeCard(31, CARD_A_ROWS, 1), freeCard(32, CARD_B_ROWS, 2), freeCard(33, CARD_A_ROWS, 2)];
const DRAWING = { phase: 'drawing' as const, drawn: [23, 2, 4] };

function claim(
  id: number,
  cardId: number,
  player: number,
  figure: ClaimView['figure'],
  status: ClaimView['status'],
  correct = true,
): ClaimView {
  return { id, card: cardId, player, figure, position: 3, status, correct };
}

const numbers = (rows: readonly (readonly (number | null)[])[]) =>
  rows.flat().filter((number): number is number => number !== null);

describe('player screen during card selection', () => {
  it('shows the cards held and the amount owed', async () => {
    await playerApp(playerView());
    expect(screen.getByRole('tab', { name: m.player_tab_game() })).toHaveAttribute('aria-selected', 'true');
    expect(hud(m.hud_owed())).toBe(money(200));
    expect(screen.getByRole('heading', { name: m.my_cards_title({ count: 2 }) })).toBeInTheDocument();
    expect(card(21)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 21 }) })).not.toBeInTheDocument();
  });

  it('asks for random cards', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView({ public: { availableCards: FREE } }));
    const count = screen.getByLabelText(m.quick_pick_label());
    await user.clear(count);
    await user.type(count, '2');
    await user.click(button(m.quick_pick_button()));
    expect(commandsOf(app)).toEqual([{ type: 'quickPick', count: 2 }]);
  });

  it('says when no free cards are left', async () => {
    await playerApp(playerView());
    expect(screen.getByText(m.no_cards_available())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.quick_pick_button() })).not.toBeInTheDocument();
  });

  it('releases a card after confirming', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView());
    await user.click(within(card(22)).getByRole('button', { name: m.release_card_button() }));
    const dialog = screen.getByRole('dialog', { name: m.release_card_title({ card: 22 }) });
    await user.click(within(dialog).getByRole('button', { name: m.release_card_button() }));
    expect(commandsOf(app)).toEqual([{ type: 'releaseCard', card: 22 }]);
  });

  it('labels paper cards without a release button', async () => {
    await playerApp(playerView({ ownCards: [ownCard(21, CARD_A_ROWS, { onPaper: true })] }));
    expect(within(card(21)).getByText(m.paper_card_label())).toBeInTheDocument();
    expect(within(card(21)).queryByRole('button', { name: m.release_card_button() })).not.toBeInTheDocument();
  });

  it('owes nothing while resting', async () => {
    await playerApp(playerView({ public: { players: [{ ...ANA, resting: true }, CARMEN] } }));
    expect(screen.getAllByText(m.resting_notice())[0]).toBeInTheDocument();
    expect(hud(m.hud_owed())).toBe(money(0));
  });
});

describe('card catalogue', () => {
  async function openCatalogue(view = playerView({ public: { availableCards: FREE } })) {
    const user = userEvent.setup();
    const app = await playerApp(view);
    await user.click(button(m.choose_cards_button()));
    return { user, app };
  }

  const listed = () =>
    screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent?.trim());

  it('lists the free cards and reserves one', async () => {
    const { user, app } = await openCatalogue();
    expect(listed()).toEqual(['Cartón nº 31', 'Cartón nº 32', 'Cartón nº 33']);
    await user.click(screen.getAllByRole('button', { name: m.reserve_button() })[1]!);
    expect(commandsOf(app)).toEqual([{ type: 'reserveCard', card: 32 }]);
  });

  it('keeps cards with favourite numbers, most favourites first', async () => {
    const { user } = await openCatalogue();
    await user.click(screen.getByText(m.filter_favourites()));
    await user.click(button(m.filter_favourite_number({ number: 36 })));
    await user.click(button(m.filter_favourite_number({ number: 77 })));
    await user.click(button(m.filter_favourite_number({ number: 2 })));
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 31', 'Cartón nº 33']);
    expect(screen.getByText(m.favourites_count({ count: 2 }))).toBeInTheDocument();

    await user.click(button(m.filter_favourite_number({ number: 2 })));
    expect(listed()).toEqual(['Cartón nº 32']);
    expect(screen.getByText(m.cards_matching({ count: 1 }))).toBeInTheDocument();
  });

  it('orders by odd numbers and filters by series, then clears', async () => {
    const { user } = await openCatalogue();
    await user.click(screen.getByLabelText(m.order_odd()));
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 31', 'Cartón nº 33']);
    await user.selectOptions(screen.getByLabelText(m.filter_series()), '2');
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 33']);
    await user.click(button(m.filter_clear()));
    expect(listed()).toEqual(['Cartón nº 31', 'Cartón nº 32', 'Cartón nº 33']);
  });

  it('follows cards taken by other players', async () => {
    const { app } = await openCatalogue();
    await update(app, playerView({ public: { availableCards: [FREE[2]!] } }));
    expect(listed()).toEqual(['Cartón nº 33']);
  });

  it('shows the free cards in pages', async () => {
    const many = Array.from({ length: 25 }, (_, index) => freeCard(100 + index, CARD_A_ROWS));
    const { user } = await openCatalogue(playerView({ public: { availableCards: many } }));
    expect(listed()).toHaveLength(20);
    await user.click(button(m.show_more()));
    expect(listed()).toHaveLength(25);
  });

  it('goes back to the player cards', async () => {
    const { user } = await openCatalogue();
    await user.click(button(m.back_to_my_cards()));
    expect(card(21)).toBeInTheDocument();
  });
});

describe('player screen during the drawing', () => {
  it('follows the draw', async () => {
    const app = await playerApp(playerView({ game: DRAWING }));
    expect(screen.getByText('3/90')).toBeInTheDocument();
    expect(screen.queryByText(m.paused_notice())).not.toBeInTheDocument();
    await update(app, playerView({ game: { ...DRAWING, phase: 'paused' } }));
    expect(screen.getByText(m.paused_notice())).toBeInTheDocument();
  });

  it('marks a drawn number on every card that has it', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView({ game: DRAWING }));
    await user.click(cell(21, 23));
    expect(commandsOf(app)).toEqual([
      { type: 'mark', card: 21, number: 23 },
      { type: 'mark', card: 22, number: 23 },
    ]);
  });

  it('unmarks a marked number on every card', async () => {
    const user = userEvent.setup();
    const marked = [ownCard(21, CARD_A_ROWS, { marks: [23] }), ownCard(22, CARD_B_ROWS, { marks: [23] })];
    const app = await playerApp(playerView({ game: DRAWING, ownCards: marked }));
    expect(cell(22, 23)).toHaveAttribute('aria-pressed', 'true');
    await user.click(cell(22, 23));
    expect(commandsOf(app)).toEqual([
      { type: 'unmark', card: 21, number: 23 },
      { type: 'unmark', card: 22, number: 23 },
    ]);
  });

  it('marks a number that has not come out without any warning', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView({ game: DRAWING }));
    await user.click(cell(21, 45));
    expect(commandsOf(app)).toEqual([{ type: 'mark', card: 21, number: 45 }]);
    expect(within(card(21)).queryByRole('status')).not.toBeInTheDocument();
  });

  it('does not point out drawn numbers', async () => {
    await playerApp(playerView({ game: DRAWING }));
    expect(card(21).querySelectorAll('.drawn')).toHaveLength(0);
  });

  it('offers no claim for drawn but unmarked rows', async () => {
    await playerApp(playerView({ game: { ...DRAWING, drawn: numbers(CARD_B_ROWS) } }));
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 22 }) })).not.toBeInTheDocument();
  });

  it('floats the line claim when the marks complete a row, even if it is wrong, and hides it while waiting', async () => {
    const user = userEvent.setup();
    const ownCards = [ownCard(21, CARD_A_ROWS), ownCard(22, CARD_B_ROWS, { marks: numbers([CARD_B_ROWS[0]!]) })];
    const app = await playerApp(playerView({ game: DRAWING, ownCards }));
    await user.click(button(m.claim_offer_line({ card: 22 })));
    expect(commandsOf(app)).toEqual([{ type: 'claim', card: 22, figure: 'line' }]);

    await acceptAll(app);
    await update(
      app,
      playerView({ game: { ...DRAWING, claims: [claim(1, 22, ANA.id, 'line', 'pending', false)] }, ownCards }),
    );
    expect(within(card(22)).getByText(m.claim_state_pending({ figure: m.figure_line() }))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 22 }) })).not.toBeInTheDocument();
  });

  it('offers only bingo once the line is resolved', async () => {
    const ownCards = [ownCard(21, CARD_A_ROWS, { marks: numbers(CARD_A_ROWS) })];
    await playerApp(playerView({ game: { ...DRAWING, lineOpen: false }, ownCards }));
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 21 }) })).not.toBeInTheDocument();
    expect(button(m.claim_offer_bingo({ card: 21 }))).toBeInTheDocument();
  });

  it('offers only the line for a full card while the line is open', async () => {
    const ownCards = [ownCard(21, CARD_A_ROWS, { marks: numbers(CARD_A_ROWS) })];
    await playerApp(playerView({ game: DRAWING, ownCards }));
    expect(button(m.claim_offer_line({ card: 21 }))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_bingo({ card: 21 }) })).not.toBeInTheDocument();
  });

  it('shows rejected and late claims on their cards', async () => {
    await playerApp(
      playerView({
        game: {
          ...DRAWING,
          lineOpen: false,
          claims: [claim(1, 21, ANA.id, 'bingo', 'rejected'), claim(2, 22, ANA.id, 'line', 'discarded')],
        },
      }),
    );
    expect(within(card(21)).getByText(m.claim_state_rejected({ figure: m.figure_bingo() }))).toBeInTheDocument();
    expect(within(card(22)).getByText(m.claim_state_discarded({ figure: m.figure_line() }))).toBeInTheDocument();
  });

  it('says when the player is not taking part', async () => {
    await playerApp(playerView({ game: DRAWING, ownCards: [] }));
    expect(screen.getByText(m.not_playing_notice())).toBeInTheDocument();
  });

  it('offers a jump list with five cards or more', async () => {
    const ownCards = [21, 22, 23, 24, 25].map((id) => ownCard(id, CARD_A_ROWS));
    await playerApp(playerView({ game: DRAWING, ownCards }));
    const jump = screen.getByRole('navigation', { name: m.jump_to_card() });
    expect(within(jump).getAllByRole('button')).toHaveLength(5);
  });
});

describe('figure announcements', () => {
  it('announces the player own line', async () => {
    await playerApp(playerView({ game: { ...DRAWING, lineOpen: false, claims: [claim(1, 21, ANA.id, 'line', 'won')] } }));
    expect(screen.getByText(m.you_won_line())).toBeInTheDocument();
    expect(within(card(21)).getByText(m.claim_state_won({ figure: m.figure_line() }))).toBeInTheDocument();
  });

  it('announces other winners by name and offers the results', async () => {
    const user = userEvent.setup();
    await playerApp(
      playerView({ game: { phase: 'finished', lineOpen: false, bingoOpen: false, claims: [claim(1, 30, CARMEN.id, 'bingo', 'won')] } }),
    );
    const winners = m.winner_entry({ nickname: 'Carmen', card: 30 });
    expect(screen.getByText(m.others_won_bingo({ winners }))).toBeInTheDocument();
    await user.click(button(m.see_results_button()));
    expect(screen.getByRole('tab', { name: m.player_tab_results() })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('player results', () => {
  const finished = (amountCents: number) =>
    playerView({
      game: {
        phase: 'finished',
        number: 2,
        settlement: {
          poolCents: 1000,
          payouts: [
            { card: 21, player: ANA.id, figure: 'line', amountCents },
            { card: 30, player: CARMEN.id, figure: 'bingo', amountCents: 700 },
          ],
          hostShareCents: 100,
        },
      },
      public: {
        stats: {
          gamesPlayed: 1,
          totalPoolsCents: 1000,
          totalPrizesCents: 900,
          hostShareCents: 100,
          cardRanking: [],
          playerRanking: [
            {
              player: ANA.id,
              nickname: 'Ana',
              left: false,
              gamesPlayed: 1,
              cardsPlayed: 2,
              totalSpentCents: 200,
              linesWon: 1,
              bingosWon: 0,
              totalWonCents: amountCents,
              netBalanceCents: amountCents - 200,
            },
          ],
        },
      },
    });

  it('highlights the player prizes and shows their balance', async () => {
    await playerApp(finished(200), 'results');
    const label = m.payout_label({ figure: m.figure_line(), nickname: 'Ana', card: 21 });
    expect(screen.getByText(m.your_prize({ label }))).toBeInTheDocument();
    expect(screen.getByText(m.payout_label({ figure: m.figure_bingo(), nickname: 'Carmen', card: 30 }))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: m.my_balance_title() })).toBeInTheDocument();
    expect(screen.getByText(m.balance_won()).nextElementSibling?.textContent).toBe(money(200));
  });

  it('follows corrections by the host', async () => {
    const app = await playerApp(finished(200), 'results');
    await update(app, finished(150));
    expect(screen.getByText(m.balance_won()).nextElementSibling?.textContent).toBe(money(150));
  });

  it('waits for the first game', async () => {
    await playerApp(playerView(), 'results');
    expect(screen.getByText(m.no_results())).toBeInTheDocument();
  });
});

describe('player account', () => {
  it('renames the player', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView(), 'me');
    const name = screen.getByLabelText(m.field_player_name());
    await user.clear(name);
    await user.type(name, 'Ana María');
    await user.click(button(m.rename_button()));
    expect(commandsOf(app)).toEqual([{ type: 'renamePlayer', player: ANA.id, nickname: 'Ana María' }]);
  });

  it('shows a taken name as an error', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView(), 'me');
    const name = screen.getByLabelText(m.field_player_name());
    await user.clear(name);
    await user.type(name, 'Carmen');
    await user.click(button(m.rename_button()));
    const { requestId } = sentCommands(app).at(-1)!;
    await act(() => app.transport.latest.receive({ type: 'rejected', requestId, code: 'nickname_taken', message: '' }));
    expect(screen.getByText(m.error_nickname_taken())).toBeInTheDocument();
  });

  it('rests only during card selection', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView(), 'me');
    await user.click(button(m.rest_me_button()));
    expect(commandsOf(app)).toEqual([{ type: 'setResting', player: ANA.id, resting: true }]);

    await update(app, playerView({ game: DRAWING }));
    expect(screen.queryByRole('button', { name: m.rest_me_button() })).not.toBeInTheDocument();
    expect(screen.getByText(m.rest_only_selection())).toBeInTheDocument();
  });

  it('opens the leave on this device dialog', async () => {
    const user = userEvent.setup();
    await playerApp(playerView(), 'me');
    const leaveButtons = screen.getAllByRole('button', { name: m.leave_device_button() });
    await user.click(leaveButtons.at(-1)!);
    expect(screen.getByRole('dialog', { name: m.leave_device_title() })).toBeVisible();
  });

  it('leaves the session for good and returns to the entry screen without a notice', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView(), 'me');
    await user.click(button(m.leave_session_button()));
    const dialog = screen.getByRole('dialog', { name: m.leave_session_title() });
    await user.click(within(dialog).getByRole('button', { name: m.leave_session_button() }));
    expect(commandsOf(app)).toEqual([{ type: 'removePlayer', player: ANA.id }]);

    await act(() =>
      app.transport.latest.receive({ type: 'rejected', requestId: null, code: 'token_revoked', message: '' }),
    );
    await waitFor(() => expect(window.location.hash).toBe('#/'));
    expect(screen.queryByText(m.notice_lost_access())).not.toBeInTheDocument();
    expect(app.accesses.all()).toEqual([OTHER]);
  });

  it('does not offer leaving the session during the drawing', async () => {
    await playerApp(playerView({ game: DRAWING }), 'me');
    expect(screen.queryByRole('button', { name: m.leave_session_button() })).not.toBeInTheDocument();
    expect(screen.getByText(m.leave_session_unavailable())).toBeInTheDocument();
  });
});
