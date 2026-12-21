import { act, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { encode } from 'uqr';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { m } from '../../src/paraglide/messages';
import Ball from '../../src/ui/components/Ball.svelte';
import BallEntrance from '../../src/ui/components/BallEntrance.svelte';
import CardGrid from '../../src/ui/components/CardGrid.svelte';
import ConfirmDialog from '../../src/ui/components/ConfirmDialog.svelte';
import Countdown from '../../src/ui/components/Countdown.svelte';
import Drum from '../../src/ui/components/Drum.svelte';
import NumberBoard from '../../src/ui/components/NumberBoard.svelte';
import PixelNumber from '../../src/ui/components/PixelNumber.svelte';
import QrCode from '../../src/ui/components/QrCode.svelte';
import TabBar from '../../src/ui/components/TabBar.svelte';
import DrawStage from '../../src/ui/screens/shared/DrawStage.svelte';
import { BALL_SHOWN_MS } from '../../src/lib/protocol/ballTiming';
import { PAPER_ROWS, layoutOf } from '../support/host-view';

const TABS = [
  { value: 'game', label: 'Game' },
  { value: 'players', label: 'Players' },
  { value: 'results', label: 'Results' },
];

describe('TabBar', () => {
  it('marks the current tab and moves with the arrow, Home and End keys', async () => {
    const user = userEvent.setup();
    render(TabBar, { id: 'host', label: 'Sections', tabs: TABS, value: 'game' });
    const tab = (name: string) => screen.getByRole('tab', { name });
    expect(tab('Game')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Players')).toHaveAttribute('tabindex', '-1');

    await user.click(tab('Game'));
    await user.keyboard('{ArrowRight}');
    expect(tab('Players')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Players')).toHaveFocus();

    await user.keyboard('{End}');
    expect(tab('Results')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Game')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(tab('Results')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Home}');
    expect(tab('Game')).toHaveAttribute('aria-selected', 'true');
  });

  it('moves with the up and down arrows when laid out as a side rail', async () => {
    const user = userEvent.setup();
    render(TabBar, { id: 'host', label: 'Sections', tabs: TABS, value: 'game' });
    const tab = (name: string) => screen.getByRole('tab', { name });

    await user.click(tab('Game'));
    await user.keyboard('{ArrowDown}');
    expect(tab('Players')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Players')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(tab('Results')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Results')).toHaveFocus();
  });

  it('points each tab at its panel', () => {
    render(TabBar, { id: 'host', label: 'Sections', tabs: TABS, value: 'game' });
    expect(screen.getByRole('tab', { name: 'Players' })).toHaveAttribute('aria-controls', 'host-panel-players');
  });
});

describe('ConfirmDialog', () => {
  const dialog = () => document.querySelector('dialog');

  it('runs the action and closes on confirm', async () => {
    const user = userEvent.setup();
    const onconfirm = vi.fn(async () => {});
    render(ConfirmDialog, { open: true, title: 'Remove Carmen?', text: 'She leaves the session.', confirmLabel: 'Remove', onconfirm });
    expect(screen.getByText('She leaves the session.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onconfirm).toHaveBeenCalledOnce();
    expect(dialog()).not.toHaveAttribute('open');
  });

  it('does nothing on cancel', async () => {
    const user = userEvent.setup();
    const onconfirm = vi.fn(async () => {});
    render(ConfirmDialog, { open: true, title: 'Remove Carmen?', text: 'She leaves the session.', confirmLabel: 'Remove', onconfirm });
    await user.click(screen.getByRole('button', { name: m.cancel_button() }));
    expect(onconfirm).not.toHaveBeenCalled();
    expect(dialog()).not.toHaveAttribute('open');
  });

  it('stays open and shows the error when the action fails', async () => {
    const user = userEvent.setup();
    const onconfirm = vi.fn(async () => {
      throw new Error('offline');
    });
    render(ConfirmDialog, { open: true, title: 'Remove Carmen?', text: 'She leaves the session.', confirmLabel: 'Remove', onconfirm });
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(dialog()).toHaveAttribute('open');
    expect(screen.getByRole('alert')).not.toBeEmptyDOMElement();
  });
});

describe('NumberBoard', () => {
  it('describes an empty board', () => {
    render(NumberBoard, { drawn: [] });
    expect(screen.getByRole('img', { name: m.board_empty() })).toBeInTheDocument();
  });

  it('describes the drawn balls in order and highlights the last one', () => {
    const { container } = render(NumberBoard, { drawn: [42, 7, 90] });
    expect(screen.getByRole('img', { name: m.board_drawn({ count: 3, numbers: '7, 42, 90' }) })).toBeInTheDocument();
    expect(container.querySelectorAll('.cell')).toHaveLength(90);
    expect(container.querySelectorAll('.drawn')).toHaveLength(3);
    expect(container.querySelector<SVGGElement>('.cell.last')?.dataset.number).toBe('90');
    expect(container.querySelectorAll('.pop')).toHaveLength(1);
    expect(container.querySelectorAll('.halo')).toHaveLength(1);
  });

  it('draws drawn numbers as balls in the colour of their decade and the rest as sockets', () => {
    const { container } = render(NumberBoard, { drawn: [7, 42] });
    const use = (number: number) => container.querySelector(`.cell[data-number="${number}"] use`)!;

    expect(use(7).getAttribute('href')).toMatch(/-ball$/);
    expect(use(42).getAttribute('href')).toMatch(/-ball$/);
    expect(use(8).getAttribute('href')).toMatch(/-socket$/);
    expect(use(7).getAttribute('style')).not.toBe(use(42).getAttribute('style'));
    expect(container.querySelectorAll('.bulb').length).toBeGreaterThan(40);
  });
});

describe('PixelNumber', () => {
  it('draws the digits and keeps the number readable', () => {
    const { container } = render(PixelNumber, { value: '87%' });
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('rect').length).toBeGreaterThan(10);
    expect(screen.getByText('87%')).toBeInTheDocument();
  });
});

describe('Ball', () => {
  it('draws every number at the same digit size, centred on the ball', () => {
    const one = render(Ball, { number: 7 });
    const two = render(Ball, { number: 62 });
    const transformOf = (container: HTMLElement) => container.querySelector('.digits')!.getAttribute('transform');

    expect(transformOf(one.container)).not.toContain('scale');
    expect(transformOf(two.container)).not.toContain('scale');
    expect(transformOf(one.container)).not.toBe(transformOf(two.container));
    expect(screen.getByText('62')).toBeInTheDocument();
  });

  it('colours balls by decade', () => {
    const tone = (number: number) => render(Ball, { number }).container.querySelector<HTMLElement>('.ball')!.style.getPropertyValue('--tone');
    expect(tone(3)).toBe(tone(9));
    expect(tone(3)).not.toBe(tone(13));
  });
});

describe('Drum', () => {
  it('is a decorative drawing', () => {
    const { container } = render(Drum, {});
    expect(container.querySelector('svg.drum')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('.frame')).toHaveLength(8);
  });

  it('keeps turning while the host waits', () => {
    const { container } = render(Drum, { spinning: true });
    expect(container.querySelector('.drum')).toHaveClass('spinning');
    expect(container.querySelector('.exit')).toBeNull();
  });

  it('turns once and lets the drawn ball out', () => {
    const { container } = render(Drum, { exiting: 42 });
    expect(container.querySelector('.drum')).toHaveClass('drawing');
    expect(container.querySelectorAll('.exit rect').length).toBeGreaterThan(0);
  });
});

describe('DrawStage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the ball already drawn at once and runs the draw for each new ball', async () => {
    vi.useFakeTimers();
    const { container, rerender } = render(DrawStage, { drawn: [5] });
    const drawing = () => container.querySelectorAll('.drum.drawing').length;
    expect(drawing()).toBe(0);
    expect(container.querySelector('.entrance')).not.toHaveClass('delayed');

    await rerender({ drawn: [5, 42] });
    expect(drawing()).toBe(2);
    expect(container.querySelector('.entrance')).toHaveClass('delayed');
    expect(screen.getAllByText('42').length).toBeGreaterThan(0);

    await act(() => vi.advanceTimersByTime(1800));
    expect(drawing()).toBe(0);
  });

  it('turns while the host waits for a ball', () => {
    const { container } = render(DrawStage, { drawn: [5], busy: true });
    expect(container.querySelectorAll('.drum.spinning')).toHaveLength(2);
  });
});

describe('BallEntrance', () => {
  it('shows each new ball', async () => {
    const { rerender } = render(BallEntrance, { number: 23 });
    expect(screen.getByText('23')).toBeInTheDocument();

    await rerender({ number: 57 });
    expect(screen.getByText('57')).toBeInTheDocument();
  });
});

describe('CardGrid', () => {
  const layout = layoutOf(PAPER_ROWS);

  it('shows the 27 cells and describes the card', () => {
    const { container } = render(CardGrid, { layout, label: 'Card 61' });
    expect(container.querySelectorAll('.cell')).toHaveLength(27);
    expect(container.querySelectorAll('.empty')).toHaveLength(12);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      `Card 61. ${m.card_numbers({ numbers: (layout.flat().filter(Boolean) as number[]).join(', ') })}`,
    );
  });

  it('shows drawn, marked and problem states', () => {
    const { container } = render(CardGrid, {
      layout,
      label: 'Card 61',
      drawn: [3, 25, 99],
      marks: [3],
      problemCells: new Set(['1-0']),
      problemColumns: new Set([8]),
    });
    expect(container.querySelectorAll('.drawn')).toHaveLength(2);
    expect(container.querySelectorAll('.marked')).toHaveLength(1);
    expect(container.querySelectorAll('.problem')).toHaveLength(4);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain(m.card_drawn_count({ count: 2 }));
  });

  it('turns numbers into buttons that report the mark', async () => {
    const user = userEvent.setup();
    const onnumber = vi.fn();
    render(CardGrid, { layout, label: 'Card 61', marks: [25], onnumber });
    expect(screen.getByRole('group', { name: 'Card 61' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(15);
    expect(screen.getByRole('button', { name: m.card_cell_marked({ number: 25 }) })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: m.card_cell({ number: 41 }) }));
    expect(onnumber).toHaveBeenCalledWith(41);
  });

  it('is a single tab stop moved with the arrow keys', async () => {
    const user = userEvent.setup();
    render(CardGrid, { layout, label: 'Card 61', onnumber: () => {} });
    const cell = (number: number) => screen.getByRole('button', { name: m.card_cell({ number }) });
    expect(screen.getAllByRole('button').filter((button) => button.tabIndex === 0)).toEqual([cell(3)]);

    await user.tab();
    expect(cell(3)).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(cell(25)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(cell(12)).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(cell(7)).toHaveFocus();
    await user.keyboard('{End}');
    expect(cell(90)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(cell(3)).toHaveFocus();
    expect(screen.getAllByRole('button').filter((button) => button.tabIndex === 0)).toEqual([cell(3)]);
  });
});

describe('QrCode', () => {
  it('draws exactly the matrix of the encoded text', () => {
    const value = 'https://example.org/#/join/ABC123?as=player';
    const { container } = render(QrCode, { value, label: 'Join ABC123' });
    const expected = encode(value, { ecc: 'M', border: 2 });
    const svg = screen.getByRole('img', { name: 'Join ABC123' });
    expect(svg).toHaveAttribute('viewBox', `0 0 ${expected.size} ${expected.size}`);
    const drawn = new Set(
      [...(container.querySelector('path')?.getAttribute('d') ?? '').matchAll(/M(\d+) (\d+)/g)].map(
        ([, x, y]) => `${x},${y}`,
      ),
    );
    const dark = expected.data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`${x},${y}`] : [])));
    expect(drawn).toEqual(new Set(dark));
    expect(drawn.has('2,2')).toBe(true);
    expect(drawn.has('0,0')).toBe(false);
  });
});

describe('Countdown', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down to the next ball and restarts the full interval on a new ball', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const view = render(Countdown, { intervalSeconds: 8, nextDrawAt: 1_000_000 + 8_000, drawnCount: 3 });
    expect(screen.getByRole('timer')).toHaveTextContent('8');
    await act(() => vi.advanceTimersByTime(3_000));
    expect(screen.getByRole('timer')).toHaveTextContent('5');
    expect(screen.getByRole('timer')).toHaveAccessibleName(m.countdown_label({ seconds: 5 }));

    await view.rerender({ intervalSeconds: 8, nextDrawAt: 1_000_000 + 99_000, drawnCount: 3 });
    expect(screen.getByRole('timer')).toHaveTextContent('8');
  });

  it('never trusts a device clock that is far behind the server', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(Countdown, { intervalSeconds: 5, nextDrawAt: 1_000_000 + 600_000, drawnCount: 0 });
    await act(() => vi.advanceTimersByTime(BALL_SHOWN_MS + 250));
    expect(screen.getByRole('timer')).toHaveTextContent('5');
    await act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByRole('timer')).toHaveTextContent('4');
  });

  it('waits at zero when it appears while the drawn ball is still being shown', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(Countdown, { intervalSeconds: 5, nextDrawAt: 1_000_000 + 1_000 + 5_000, drawnCount: 3 });
    expect(screen.getByRole('timer')).toHaveTextContent('0');
    await act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByRole('timer')).toHaveTextContent('5');
  });

  it('stays at zero while a new ball is shown, then counts the full interval down', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const view = render(Countdown, { intervalSeconds: 5, nextDrawAt: 1_000_000 + 5_000, drawnCount: 3 });
    await view.rerender({ intervalSeconds: 5, nextDrawAt: 1_000_000 + 99_000, drawnCount: 4 });
    expect(screen.getByRole('timer')).toHaveTextContent('0');
    await act(() => vi.advanceTimersByTime(BALL_SHOWN_MS - 250));
    expect(screen.getByRole('timer')).toHaveTextContent('0');
    await act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('timer')).toHaveTextContent('5');
    await act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByRole('timer')).toHaveTextContent('4');
    await act(() => vi.advanceTimersByTime(1_100));
    expect(screen.getByRole('timer')).toHaveTextContent('3');
  });

  it('stops at zero', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(Countdown, { intervalSeconds: 5, nextDrawAt: 1_000_000 + 2_000, drawnCount: 0 });
    await act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByRole('timer')).toHaveTextContent('0');
  });
});
