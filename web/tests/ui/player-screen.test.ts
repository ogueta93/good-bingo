import { act, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { Command } from '../../src/lib/protocol/Command';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import { formatMoney } from '../../src/ui/i18n/format';
import { cardOrder, cardRanking, cardView, stageSize, stageView } from '../../src/ui/game-views.svelte';
import { currentAddress, renderApp } from '../support/app';
import { access } from '../support/fakes';
import { CARMEN } from '../support/host-view';
import { ANA, CARD_A_ROWS, CARD_B_ROWS, freeCard, ownCard, playerView } from '../support/player-view';
import { numberDraws, playerStats, sessionStats } from '../support/stats';

const PLAYER = access({ gameCode: 'ABC123', role: 'player', token: 'ana-token', player: ANA.id });
const OTHER = access({ gameCode: 'ZZZ999', role: 'display', player: null });
const money = (cents: number) => formatMoney(cents, 'es');
const spaced = (text: string) => text.replace(/\s+/g, ' ');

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

const strip = () => document.querySelector<HTMLElement>('.stat-strip')!;
const stat = (label: string) =>
  within(strip()).getByText(label).closest('.stat')?.querySelector('.value')?.textContent?.trim();
const statBadge = (label: string) =>
  within(strip()).getByText(label).closest('.stat')?.querySelector('.badge')?.textContent?.trim();
const button = (name: string) => screen.getByRole('button', { name });
const card = (id: number) => screen.getByRole('article', { name: m.player_card_label({ card: id }) });
const cell = (cardId: number, number: number) =>
  within(card(cardId)).getByRole('button', { name: new RegExp(`^${number}(,|$)`) });

const PAID_ANA = { ...ANA, paid: true };
const PAID_PLAYERS = { players: [PAID_ANA, CARMEN] };
const shownCards = () => screen.getAllByRole('article').map((article) => article.getAttribute('aria-label'));

Element.prototype.scrollIntoView ??= function scrollIntoView() {};

beforeEach(() => {
  localStorage.clear();
  cardView.current = 'list';
  cardOrder.current = 'fixed';
  cardRanking.ids = [];
  stageView.current = 'drum';
  stageSize.current = 'large';
});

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
  return { id, card: cardId, player, figure, position: 3, status, correct, marks: [] };
}

const numbers = (rows: readonly (readonly (number | null)[])[]) =>
  rows.flat().filter((number): number is number => number !== null);

describe('player screen during card selection', () => {
  it('shows the cards held and the amount owed', async () => {
    await playerApp(playerView());
    expect(screen.getByRole('tab', { name: m.player_tab_game() })).toHaveAttribute('aria-selected', 'true');
    expect(stat(m.hud_owed())).toBe(money(200));
    expect(screen.getByText(spaced(m.pay_notice({ amount: money(200) })))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: m.my_cards_title({ count: 2 }) })).toBeInTheDocument();
    expect(card(21)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 21 }) })).not.toBeInTheDocument();
  });

  it('shows the cards, price, paid pool and single-winner prizes in the strip', async () => {
    await playerApp(playerView({ public: { players: [PAID_ANA, { ...CARMEN, paid: true, cards: 2 }] } }));
    expect(stat(m.hud_cards())).toBe('2');
    expect(stat(m.hud_card_price())).toBe(money(100));
    expect(stat(m.hud_pool())).toBe(money(400));
    expect(stat(m.hud_line_prize())).toBe(money(80));
    expect(stat(m.hud_bingo_prize())).toBe(money(280));
    expect(statBadge(m.hud_pool())).toBeUndefined();
  });

  it('counts only paid cards in the pool', async () => {
    await playerApp(playerView({ public: { players: [ANA, { ...CARMEN, paid: true, cards: 3 }] } }));
    expect(stat(m.hud_pool())).toBe(money(300));
  });

  it('adds the extra pot to the prizes and shows it beside the pool', async () => {
    await playerApp(playerView({ game: { extraPotCents: 100 }, public: PAID_PLAYERS }));
    expect(stat(m.hud_pool())).toBe(money(200));
    expect(statBadge(m.hud_pool())).toBe(m.extra_pot_badge({ amount: money(100) }));
    expect(stat(m.hud_line_prize())).toBe(money(60));
    expect(stat(m.hud_bingo_prize())).toBe(money(210));
  });

  it('rounds the prizes down to five cents with rounding on', async () => {
    const base = playerView({ game: { extraPotCents: 33 }, public: PAID_PLAYERS });
    const view = { ...base, public: { ...base.public, config: { ...base.public.config, rounding: true } } };
    await playerApp(view);
    expect(stat(m.hud_line_prize())).toBe(money(45));
    expect(stat(m.hud_bingo_prize())).toBe(money(160));
  });

  it('tells a paid player to ask for the payment to be undone to change cards', async () => {
    await playerApp(playerView({ public: { availableCards: FREE, players: [PAID_ANA, CARMEN] } }));
    expect(stat(m.hud_paid())).toBe(money(200));
    expect(within(strip()).queryByText(m.hud_owed())).not.toBeInTheDocument();
    expect(screen.getByText(m.paid_notice())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.quick_pick_button() })).not.toBeInTheDocument();
    expect(within(card(21)).queryByRole('button', { name: m.release_short() })).not.toBeInTheDocument();
  });

  it('asks for random cards', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView({ public: { availableCards: FREE } }));
    const count = screen.getByLabelText(m.quick_pick_label());
    await user.clear(count);
    await user.type(count, '2');
    await user.click(button(m.quick_pick_button()));
    expect(commandsOf(app)).toEqual([{ type: 'quickPick', player: null, count: 2 }]);
  });

  it('says when no free cards are left', async () => {
    await playerApp(playerView());
    expect(screen.getByText(m.no_cards_available())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.quick_pick_button() })).not.toBeInTheDocument();
  });

  it('releases a card after confirming', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView());
    await user.click(within(card(22)).getByRole('button', { name: m.release_short() }));
    const dialog = screen.getByRole('dialog', { name: m.release_card_title({ card: 22 }) });
    await user.click(within(dialog).getByRole('button', { name: m.release_card_button() }));
    expect(commandsOf(app)).toEqual([{ type: 'releaseCard', card: 22 }]);
  });

  it('labels paper cards without a release button', async () => {
    await playerApp(playerView({ ownCards: [ownCard(21, CARD_A_ROWS, { onPaper: true })] }));
    expect(within(card(21)).getByText(m.paper_card_label())).toBeInTheDocument();
    expect(within(card(21)).queryByRole('button', { name: m.release_short() })).not.toBeInTheDocument();
  });

  it('owes nothing while resting', async () => {
    await playerApp(playerView({ public: { players: [{ ...ANA, resting: true }, CARMEN] } }));
    expect(screen.getAllByText(m.resting_notice())[0]).toBeInTheDocument();
    expect(stat(m.hud_owed())).toBe(money(0));
  });
});

describe('extra pot notices', () => {
  it('tells the player when the Game Master sets the extra pot', async () => {
    const app = await playerApp(playerView());
    await act(() =>
      app.transport.latest.receive({ type: 'event', event: { type: 'extraPotChanged', amountCents: 150 } }),
    );
    expect(screen.getByText(spaced(m.extra_pot_changed_notice({ amount: money(150) })))).toBeInTheDocument();
    expect(statBadge(m.hud_pool())).toBe(m.extra_pot_badge({ amount: money(150) }));
  });

  it('tells the player when the Game Master removes the extra pot', async () => {
    const app = await playerApp(playerView({ game: { extraPotCents: 150 } }));
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'extraPotChanged', amountCents: 0 } }));
    expect(screen.getByText(m.extra_pot_removed_notice())).toBeInTheDocument();
    expect(statBadge(m.hud_pool())).toBeUndefined();
  });
});

describe('aborted game notice', () => {
  it('stays until the player closes it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const app = await playerApp(playerView({ game: { phase: 'drawing', drawn: [42] } }));
      await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'gameAborted', game: 1 } }));
      const notice = () => screen.queryByText(m.game_aborted_notice({ number: 1 }));
      expect(notice()).toBeInTheDocument();

      await act(() => vi.advanceTimersByTime(20000));
      expect(notice()).toBeInTheDocument();

      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(within(notice()!.closest('[role="status"]')!).getByRole('button', { name: m.close_button() }));
      expect(notice()).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('session closed notice', () => {
  const GALA = { awards: [], podium: [{ player: ANA.id, wonCents: 300 }] };

  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  async function closeSession(gala: typeof GALA | null) {
    const app = await playerApp(playerView({ game: { phase: 'finished' } }));
    await act(() => app.transport.latest.receive({ type: 'event', event: { type: 'sessionClosed', gala } }));
    return app;
  }

  it('invites the player to watch the gala on the TV and stays until closed', async () => {
    await closeSession(GALA);
    const notice = () => screen.queryByText(m.session_closed_gala_notice());
    expect(notice()).toBeInTheDocument();

    await act(() => vi.advanceTimersByTime(20000));
    expect(notice()).toBeInTheDocument();

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(within(notice()!.closest('[role="status"]')!).getByRole('button', { name: m.close_button() }));
    expect(notice()).not.toBeInTheDocument();
  });

  it('says the session has ended without mentioning a gala when there is none', async () => {
    await closeSession(null);
    expect(screen.getByText(m.session_closed_notice())).toBeInTheDocument();
    expect(screen.queryByText(m.session_closed_gala_notice())).not.toBeInTheDocument();
  });
});

describe('card catalogue', () => {
  async function openCatalogue(view = playerView({ public: { availableCards: FREE } })) {
    const user = userEvent.setup();
    const app = await playerApp(view);
    await user.click(button(m.choose_cards_button()));
    return { user, app };
  }

  async function openFilters(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: new RegExp(`^${m.filters_button()}`) }));
    return screen.getByRole('dialog', { name: m.catalogue_title() });
  }

  const listed = () =>
    screen
      .queryAllByRole('heading', { level: 3, hidden: true })
      .map((heading) => heading.textContent?.trim());

  it('shows the free cards one by one and reserves the shown one', async () => {
    const { user, app } = await openCatalogue();
    expect(listed()).toEqual(['Cartón nº 31', 'Cartón nº 32', 'Cartón nº 33']);
    expect(screen.getAllByRole('button', { name: m.reserve_button() })).toHaveLength(1);
    await user.click(button(m.reserve_button()));
    expect(commandsOf(app)).toEqual([{ type: 'reserveCard', card: 31 }]);
  });

  it('keeps cards with favourite numbers, most favourites first', async () => {
    const { user } = await openCatalogue();
    const filters = await openFilters(user);
    await user.click(within(filters).getByText(m.filter_favourites()));
    await user.click(within(filters).getByRole('button', { name: m.filter_favourite_number({ number: 36 }) }));
    await user.click(within(filters).getByRole('button', { name: m.filter_favourite_number({ number: 77 }) }));
    await user.click(within(filters).getByRole('button', { name: m.filter_favourite_number({ number: 2 }) }));
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 31', 'Cartón nº 33']);

    await user.click(within(filters).getByRole('button', { name: m.filter_favourite_number({ number: 2 }) }));
    expect(listed()).toEqual(['Cartón nº 32']);
    await user.click(within(filters).getByRole('button', { name: m.filters_done({ count: 1 }) }));
    expect(screen.queryByRole('dialog', { name: m.catalogue_title() })).not.toBeInTheDocument();
  });

  it('orders by odd numbers and filters by series, then clears', async () => {
    const { user } = await openCatalogue();
    const filters = await openFilters(user);
    await user.click(within(filters).getByLabelText(m.order_odd()));
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 31', 'Cartón nº 33']);
    await user.selectOptions(within(filters).getByLabelText(m.filter_series()), '2');
    expect(listed()).toEqual(['Cartón nº 32', 'Cartón nº 33']);
    await user.click(within(filters).getByRole('button', { name: m.filter_clear() }));
    expect(listed()).toEqual(['Cartón nº 31', 'Cartón nº 32', 'Cartón nº 33']);
  });

  it('follows cards taken by other players', async () => {
    const { app } = await openCatalogue();
    await update(app, playerView({ public: { availableCards: [FREE[2]!] } }));
    expect(listed()).toEqual(['Cartón nº 33']);
  });

  it('goes back to the player cards', async () => {
    const { user } = await openCatalogue();
    await user.click(button(m.back_to_my_cards({ count: 2 })));
    expect(card(21)).toBeInTheDocument();
  });
});

describe('player screen during the drawing', () => {
  const drawing = (changes: Parameters<typeof playerView>[0] = {}) =>
    playerView({ ...changes, game: { ...DRAWING, ...changes.game }, public: { ...PAID_PLAYERS, ...changes.public } });

  it('follows the draw', async () => {
    const app = await playerApp(drawing());
    expect(screen.getByText('3/90')).toBeInTheDocument();
    expect(screen.queryByText(m.paused_plain_notice())).not.toBeInTheDocument();
    await update(app, drawing({ game: { phase: 'paused' } }));
    expect(screen.getByText(m.paused_plain_notice())).toBeInTheDocument();
    await update(app, drawing({ game: { phase: 'paused', claims: [claim(1, 30, CARMEN.id, 'line', 'pending')] } }));
    expect(screen.getByText(m.paused_notice())).toBeInTheDocument();
  });

  it('marks a drawn number on every card that has it', async () => {
    const user = userEvent.setup();
    const app = await playerApp(drawing());
    await user.click(cell(21, 23));
    expect(commandsOf(app)).toEqual([
      { type: 'mark', card: 21, number: 23 },
      { type: 'mark', card: 22, number: 23 },
    ]);
  });

  it('unmarks a marked number on every card', async () => {
    const user = userEvent.setup();
    const marked = [ownCard(21, CARD_A_ROWS, { marks: [23] }), ownCard(22, CARD_B_ROWS, { marks: [23] })];
    const app = await playerApp(drawing({ ownCards: marked }));
    expect(cell(22, 23)).toHaveAttribute('aria-pressed', 'true');
    await user.click(cell(22, 23));
    expect(commandsOf(app)).toEqual([
      { type: 'unmark', card: 21, number: 23 },
      { type: 'unmark', card: 22, number: 23 },
    ]);
  });

  it('marks a number that has not come out without any warning', async () => {
    const user = userEvent.setup();
    const app = await playerApp(drawing());
    await user.click(cell(21, 45));
    expect(commandsOf(app)).toEqual([{ type: 'mark', card: 21, number: 45 }]);
    expect(within(card(21)).queryByRole('status')).not.toBeInTheDocument();
  });

  it('does not point out drawn numbers', async () => {
    await playerApp(drawing());
    expect(card(21).querySelectorAll('.drawn')).toHaveLength(0);
  });

  it('offers no claim for drawn but unmarked rows', async () => {
    await playerApp(drawing({ game: { drawn: numbers(CARD_B_ROWS) } }));
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 22 }) })).not.toBeInTheDocument();
  });

  it('floats the line claim when the marks complete a row, even if it is wrong, and hides it while waiting', async () => {
    const user = userEvent.setup();
    const ownCards = [ownCard(21, CARD_A_ROWS), ownCard(22, CARD_B_ROWS, { marks: numbers([CARD_B_ROWS[0]!]) })];
    const app = await playerApp(drawing({ ownCards }));
    await user.click(button(m.claim_offer_line({ card: 22 })));
    expect(commandsOf(app)).toEqual([]);
    expect(within(card(21)).queryByRole('button', { name: m.claim_line_for_card() })).not.toBeInTheDocument();
    await user.click(within(card(22)).getByRole('button', { name: m.claim_line_for_card() }));
    expect(commandsOf(app)).toEqual([{ type: 'claim', card: 22, figure: 'line' }]);

    await acceptAll(app);
    await update(app, drawing({ game: { claims: [claim(1, 22, ANA.id, 'line', 'pending', false)] }, ownCards }));
    expect(within(card(22)).getByText(m.claim_state_pending({ figure: m.figure_line() }))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 22 }) })).not.toBeInTheDocument();
  });

  it('offers only bingo once the line is resolved', async () => {
    const ownCards = [ownCard(21, CARD_A_ROWS, { marks: numbers(CARD_A_ROWS) })];
    await playerApp(drawing({ game: { lineOpen: false }, ownCards }));
    expect(screen.queryByRole('button', { name: m.claim_offer_line({ card: 21 }) })).not.toBeInTheDocument();
    expect(button(m.claim_offer_bingo({ card: 21 }))).toBeInTheDocument();
  });

  it('offers only the line for a full card while the line is open', async () => {
    const ownCards = [ownCard(21, CARD_A_ROWS, { marks: numbers(CARD_A_ROWS) })];
    await playerApp(drawing({ ownCards }));
    expect(button(m.claim_offer_line({ card: 21 }))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.claim_offer_bingo({ card: 21 }) })).not.toBeInTheDocument();
  });

  it('shows for a while the rejected and late claims on their cards', async () => {
    const app = await playerApp(
      drawing({ game: { lineOpen: false, claims: [claim(71, 21, ANA.id, 'bingo', 'pending'), claim(72, 22, ANA.id, 'line', 'pending')] } }),
    );
    await update(
      app,
      drawing({ game: { lineOpen: false, claims: [claim(71, 21, ANA.id, 'bingo', 'rejected'), claim(72, 22, ANA.id, 'line', 'discarded')] } }),
    );
    expect(within(card(21)).getByText(m.claim_state_rejected({ figure: m.figure_bingo() }))).toBeInTheDocument();
    expect(within(card(22)).getByText(m.claim_state_discarded({ figure: m.figure_line() }))).toBeInTheDocument();
  });

  describe('with the game box turned off by the host', () => {
    const stageChanged = (app: App, visible: boolean) =>
      act(() => app.transport.latest.receive({ type: 'event', event: { type: 'playerStageChanged', visible } }));
    const stageControls = () => screen.queryByRole('group', { name: m.stage_view_label() });

    it('leaves only the cards, with their marks, and the figures at the top', async () => {
      const app = await playerApp(drawing({ ownCards: [ownCard(21, CARD_A_ROWS, { marks: [23] })] }));
      expect(stageControls()).toBeInTheDocument();
      await stageChanged(app, false);
      expect(stageControls()).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: m.stage_larger() })).not.toBeInTheDocument();
      expect(screen.queryByText(m.phase_drawing())).not.toBeInTheDocument();
      expect(cell(21, 23)).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('3/90')).toBeInTheDocument();
    });

    it('comes back with the view and size chosen on the device', async () => {
      stageView.current = 'board';
      stageSize.current = 'small';
      const app = await playerApp(drawing({ public: { playerStageVisible: false } }));
      await stageChanged(app, true);
      expect(button(m.stage_view_board())).toHaveAttribute('aria-pressed', 'true');
      expect(button(m.stage_larger())).toBeEnabled();
    });

    it('still says that the game is paused', async () => {
      await playerApp(drawing({ game: { phase: 'paused' }, public: { playerStageVisible: false } }));
      expect(screen.getByText(m.paused_plain_notice())).toBeInTheDocument();
    });

    it('sends whoever is not taking part to the TV', async () => {
      await playerApp(drawing({ ownCards: [], public: { playerStageVisible: false } }));
      expect(screen.getByText(m.not_playing_tv_notice())).toBeInTheDocument();
      expect(screen.queryByText(m.not_playing_notice())).not.toBeInTheDocument();
    });
  });

  it('says when the player is not taking part', async () => {
    await playerApp(drawing({ ownCards: [] }));
    expect(screen.getByText(m.not_playing_notice())).toBeInTheDocument();
  });

  it('leaves an unpaid player out of the game', async () => {
    await playerApp(playerView({ game: DRAWING }));
    expect(screen.getByText(m.not_playing_notice())).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});

describe('card order while drawing', () => {
  const CLOSE_TO_LINE = numbers([CARD_B_ROWS[0]!]).slice(0, 4);
  const view = (marksOf21: number[] = [], drawn = DRAWING.drawn) =>
    playerView({
      game: { ...DRAWING, drawn },
      public: PAID_PLAYERS,
      ownCards: [ownCard(21, CARD_A_ROWS, { marks: marksOf21 }), ownCard(22, CARD_B_ROWS, { marks: CLOSE_TO_LINE })],
    });
  const orderToggle = () => button(m.card_order_toggle());

  it('keeps the cards in their order by default', async () => {
    await playerApp(view());
    expect(orderToggle()).toHaveAttribute('aria-pressed', 'false');
    expect(shownCards()).toEqual([m.player_card_label({ card: 21 }), m.player_card_label({ card: 22 })]);
  });

  it('puts the cards closest to the figure first when asked, and follows each ball', async () => {
    const user = userEvent.setup();
    const app = await playerApp(view());
    await user.click(orderToggle());
    expect(orderToggle()).toHaveAttribute('aria-pressed', 'true');
    expect(cardOrder.current).toBe('progress');
    expect(shownCards()).toEqual([m.player_card_label({ card: 22 }), m.player_card_label({ card: 21 })]);

    await update(app, view(numbers([CARD_A_ROWS[0]!]), [...DRAWING.drawn, 45]));
    expect(shownCards()).toEqual([m.player_card_label({ card: 21 }), m.player_card_label({ card: 22 })]);
  });

  it('freezes the last order once switched back to fixed', async () => {
    const user = userEvent.setup();
    const app = await playerApp(view());
    await user.click(orderToggle());
    await user.click(orderToggle());
    expect(cardOrder.current).toBe('fixed');
    expect(shownCards()).toEqual([m.player_card_label({ card: 22 }), m.player_card_label({ card: 21 })]);

    await update(app, view(numbers([CARD_A_ROWS[0]!]), [...DRAWING.drawn, 45]));
    expect(shownCards()).toEqual([m.player_card_label({ card: 22 }), m.player_card_label({ card: 21 })]);
  });
  it.each(['list', 'compact'] as const)('lays the cards of the %s view in one grid, keeping their order', async (shown) => {
    cardView.current = shown;
    await playerApp(view());
    const slots = document.querySelectorAll('.my-cards .slots > .slot');
    expect(slots).toHaveLength(2);
    expect([...slots].map((slot) => slot.querySelector('article')?.getAttribute('aria-label'))).toEqual([
      m.player_card_label({ card: 21 }),
      m.player_card_label({ card: 22 }),
    ]);
  });
});

describe('figure announcements', () => {
  it('announces the player own line', async () => {
    await playerApp(
      playerView({
        game: { ...DRAWING, lineOpen: false, claims: [claim(1, 21, ANA.id, 'line', 'won')] },
        public: PAID_PLAYERS,
      }),
    );
    expect(screen.getByText(spaced(m.you_won_line({ amount: money(40) })))).toBeInTheDocument();
    expect(card(21)).toHaveClass('won');
  });

  it('keeps a closed announcement closed after reloading, until a new one arrives', async () => {
    const user = userEvent.setup();
    const lineWon = playerView({
      game: { ...DRAWING, lineOpen: false, claims: [claim(1, 21, ANA.id, 'line', 'won')] },
      public: PAID_PLAYERS,
    });
    const first = await playerApp(lineWon);
    const announcement = spaced(m.you_won_line({ amount: money(40) }));
    const banner = screen.getByText(announcement).closest('.figure-banner, .neon-frame') as HTMLElement;
    await user.click(within(banner).getByRole('button', { name: m.close_button() }));
    expect(screen.queryByText(announcement)).not.toBeInTheDocument();
    first.unmount();

    const reloaded = await playerApp(lineWon);
    expect(screen.queryByText(announcement)).not.toBeInTheDocument();

    await update(
      reloaded,
      playerView({
        game: {
          ...DRAWING,
          lineOpen: false,
          bingoOpen: false,
          claims: [claim(1, 21, ANA.id, 'line', 'won'), claim(2, 30, CARMEN.id, 'bingo', 'won')],
        },
        public: PAID_PLAYERS,
      }),
    );
    expect(screen.getByText(m.others_won_bingo({ winners: m.winner_entry({ nickname: 'Carmen', card: 30 }) }))).toBeInTheDocument();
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
          carryOverCents: 0,
        },
      },
      public: {
        stats: sessionStats({
          gamesPlayed: 1,
          totalPoolsCents: 1000,
          totalPrizesCents: 900,
          hostShareCents: 100,
          playerRanking: [
            playerStats({
              player: ANA.id,
              nickname: 'Ana',
              cardsPlayed: 2,
              totalSpentCents: 200,
              linesWon: 1,
              totalWonCents: amountCents,
              netBalanceCents: amountCents - 200,
            }),
          ],
        }),
      },
    });

  it('highlights the player prizes and shows their balance', async () => {
    await playerApp(finished(200), 'results');
    const label = m.payout_label({ nickname: 'Ana', card: 21 });
    expect(screen.getByText(m.your_prize({ label }))).toBeInTheDocument();
    expect(screen.getByText(m.payout_label({ nickname: 'Carmen', card: 30 }))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: m.stats_you_title() })).toBeInTheDocument();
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

  it('keeps the name between games only', async () => {
    await playerApp(playerView({ game: DRAWING }), 'me');
    expect(screen.getByLabelText(m.field_player_name())).toBeDisabled();
    expect(screen.queryByRole('button', { name: m.rename_button() })).not.toBeInTheDocument();
    expect(screen.getAllByText(m.change_between_games()).length).toBeGreaterThan(0);
  });

  it('rests only during card selection', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView());
    await user.click(button(m.resting_title()));
    const dialog = screen.getByRole('dialog', { name: m.resting_title() });
    await user.click(within(dialog).getByRole('button', { name: m.rest_me_button() }));
    expect(commandsOf(app)).toEqual([{ type: 'setResting', player: ANA.id, resting: true }]);

    await update(app, playerView({ game: DRAWING }));
    expect(within(dialog).queryByRole('button', { name: m.rest_me_button() })).not.toBeInTheDocument();
    expect(within(dialog).getByText(m.rest_only_selection())).toBeInTheDocument();
  });

  it('leaves on this device from the leave dialog', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView());
    await user.click(button(m.leave_title()));
    const dialog = screen.getByRole('dialog', { name: m.leave_title() });
    await user.click(within(dialog).getByRole('button', { name: m.leave_device_button() }));
    await waitFor(() => expect(currentAddress()).toBe('/'));
    expect(app.accesses.all()).toEqual([OTHER]);
    expect(commandsOf(app)).toEqual([]);
  });

  it('leaves the session for good and returns to the entry screen without a notice', async () => {
    const user = userEvent.setup();
    const app = await playerApp(playerView());
    await user.click(button(m.leave_title()));
    await user.click(within(screen.getByRole('dialog', { name: m.leave_title() })).getByRole('button', { name: m.leave_session_button() }));
    const dialog = screen.getByRole('dialog', { name: m.leave_session_title() });
    await user.click(within(dialog).getByRole('button', { name: m.leave_session_button() }));
    expect(commandsOf(app)).toEqual([{ type: 'removePlayer', player: ANA.id }]);

    await act(() =>
      app.transport.latest.receive({ type: 'rejected', requestId: null, code: 'token_revoked', message: '' }),
    );
    await waitFor(() => expect(currentAddress()).toBe('/'));
    expect(screen.queryByText(m.notice_lost_access())).not.toBeInTheDocument();
    expect(app.accesses.all()).toEqual([OTHER]);
  });

  it('does not offer leaving the session during the drawing', async () => {
    const user = userEvent.setup();
    await playerApp(playerView({ game: DRAWING }));
    await user.click(button(m.leave_title()));
    const dialog = screen.getByRole('dialog', { name: m.leave_title() });
    expect(within(dialog).queryByRole('button', { name: m.leave_session_button() })).not.toBeInTheDocument();
    expect(within(dialog).getByText(m.leave_session_unavailable())).toBeInTheDocument();
  });
});

describe('special number scenes on the player screen', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('never shows a scene', async () => {
    const app = await playerApp(playerView({ game: DRAWING }));
    await update(app, playerView({ game: { ...DRAWING, drawn: [...DRAWING.drawn, 22] } }));
    await act(() => vi.advanceTimersByTime(10_000));
    expect(document.querySelector('.special-scene')).toBeNull();
  });
});

describe('player session statistics', () => {
  const shown = (text: string) => text.replace(/\s/g, ' ');
  const valueOf = (label: string) => shown(screen.getByText(label).nextElementSibling?.textContent ?? '');

  function withStats(anaWonCents: number) {
    return playerView({
      public: {
        stats: sessionStats({
          gamesPlayed: 2,
          totalPrizesCents: 2700,
          numberDraws: numberDraws({ 44: 2 }),
          playerRanking: [
            playerStats({ player: CARMEN.id, nickname: 'Carmen', totalWonCents: 1700, position: 1, bingosWon: 2 }),
            playerStats({
              player: ANA.id,
              nickname: 'Ana',
              totalWonCents: anaWonCents,
              position: 2,
              linesWon: 1,
              bingosWon: 1,
              biggestPrizeCents: anaWonCents - 200,
              bestCard: { card: 12, wonCents: anaWonCents },
            }),
            playerStats({ player: 7, nickname: 'Luis', position: 3 }),
          ],
          lineLeader: { player: ANA.id, count: 1 },
          bingoLeader: { player: CARMEN.id, count: 2 },
        }),
      },
    });
  }

  it('shows the player their own highlights', async () => {
    await playerApp(withStats(1000), 'results');
    expect(valueOf(m.stats_lines())).toBe('1');
    expect(valueOf(m.stats_bingos())).toBe('1');
    expect(valueOf(m.stats_biggest_prize())).toBe(shown(money(800)));
    expect(valueOf(m.stats_best_card())).toBe(shown(m.stats_card({ card: 12 }) + money(1000)));
    expect(valueOf(m.stats_position())).toBe(m.stats_position_value({ position: 2 }));
  });

  it('leaves out what the player has not won', async () => {
    await playerApp(playerView({ me: 7, public: { stats: withStats(1000).public.stats } }), 'results');
    expect(valueOf(m.stats_position())).toBe(m.stats_position_value({ position: 3 }));
    expect(screen.queryByText(m.stats_lines())).toBeNull();
    expect(screen.queryByText(m.stats_biggest_prize())).toBeNull();
    expect(screen.queryByText(m.stats_best_card())).toBeNull();
  });

  it('shows the session and the other relevant players', async () => {
    await playerApp(withStats(1000), 'results');
    expect(valueOf(m.stats_total_prizes())).toBe(shown(money(2700)));
    expect(valueOf(m.stats_most_drawn())).toBe('44' + m.stats_draws({ count: 2 }));
    const top = within(screen.getByRole('list', { name: m.stats_top_winners() })).getAllByRole('listitem');
    expect(top.map((row) => row.querySelector('.name')?.textContent?.trim())).toEqual(['Carmen', 'Ana']);
    expect(valueOf(m.stats_line_leader())).toBe('Ana' + m.stats_lines_count({ count: 1 }));
    expect(valueOf(m.stats_bingo_leader())).toBe('Carmen' + m.stats_bingos_count({ count: 2 }));
  });

  it('follows corrections by the host', async () => {
    const app = await playerApp(withStats(1000), 'results');
    await update(app, withStats(600));
    expect(valueOf(m.stats_biggest_prize())).toBe(shown(money(400)));
  });
});
