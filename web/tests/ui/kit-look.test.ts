import { act, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BallEntrance from '../../src/ui/components/BallEntrance.svelte';
import Button from '../../src/ui/components/Button.svelte';
import Drum from '../../src/ui/components/Drum.svelte';
import HudCounter from '../../src/ui/components/HudCounter.svelte';
import KitFrame from '../../src/ui/components/KitFrame.svelte';
import Panel from '../../src/ui/components/Panel.svelte';
import PayoutPanel from '../../src/ui/components/PayoutPanel.svelte';
import DrawStage from '../../src/ui/screens/shared/DrawStage.svelte';
import { text } from '../support/snippets';

vi.mock('../../src/adapters/asset-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/adapters/asset-kit')>();
  const buttons = ['btn_draw', 'btn_claim', 'btn_buy', 'btn_play', 'btn_quick'].flatMap((piece) =>
    ['', '_hover', '_pressed', '_disabled'].map((state) => piece + state),
  );
  const derived = [
    ...buttons,
    ...['hud_match', 'hud_picks', 'hud_prize'].flatMap((hud) => [`${hud}_band`, `${hud}_body`]),
    'main_payout_panel',
    'main_keno_table',
    'main_lottery_drum',
    'main_lottery_drum_lights',
  ];
  const originals = ['sym_ticket', 'sym_ticket_winner', 'sym_money_bag', 'sym_ball_blank', 'sym_ball_blank_green', 'cur_coin'];
  const urls = (names: string[]) => Object.fromEntries(names.map((name) => [`/folder/${name}.png`, `/kit/${name}.png`]));
  const kit = actual.createAssetKit(
    { ...urls(originals), ...urls(['anim_ball_roll', 'anim_drum_spin']) },
    urls(derived),
    true,
  );
  return { ...actual, kitPiece: kit.kitPiece, kitFrame: kit.kitFrame };
});

function styleOf(element: Element): string {
  return element.getAttribute('style') ?? '';
}

describe('KitFrame with the kit', () => {
  it('draws the piece as a stretchable frame with its state pieces', () => {
    const { container } = render(KitFrame, {
      piece: 'btn_draw',
      tone: 'green',
      states: { hover: 'btn_draw_hover', pressed: 'btn_draw_pressed' },
    });
    const frame = container.querySelector('.frame')!;

    expect(frame).toHaveClass('frame-kit', 'tone-green');
    expect(styleOf(frame)).toContain('--frame-image: url("/kit/btn_draw.png")');
    expect(styleOf(frame)).toContain('--frame-slice: 6 4 12 13 fill');
    expect(styleOf(frame)).toContain('--frame-image-hover: url("/kit/btn_draw_hover.png")');
    expect(styleOf(frame)).toContain('--frame-slice-pressed: 8 4 10 13 fill');
  });

  it('scales a frame to twice the pixel size when asked', () => {
    const { container } = render(KitFrame, { piece: 'main_payout_panel', tone: 'sign', scale: 2 });

    expect(styleOf(container.querySelector('.frame')!)).toContain('--frame-px: calc(var(--px) * 2)');
  });
});

describe('Button with the kit', () => {
  it.each([
    ['primary', 'btn_draw'],
    ['claim', 'btn_claim'],
    ['secondary', 'btn_buy'],
    ['danger', 'btn_play'],
    ['info', 'btn_quick'],
  ] as const)('uses the kit button of the %s variant and its states', (variant, piece) => {
    render(Button, { variant, children: text('Go') });
    const button = screen.getByRole('button', { name: 'Go' });

    expect(button).toHaveClass('frame-kit');
    expect(styleOf(button)).toContain(`url("/kit/${piece}.png")`);
    expect(styleOf(button)).toContain(`url("/kit/${piece}_hover.png")`);
    expect(styleOf(button)).toContain(`url("/kit/${piece}_pressed.png")`);
    expect(styleOf(button)).toContain(`url("/kit/${piece}_disabled.png")`);
  });

  it('is disabled and announced as busy while busy', () => {
    render(Button, { busy: true, children: text('Draw') });
    const button = screen.getByRole('button', { name: 'Draw' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});

describe('Panel with the kit', () => {
  it('writes the title in the header band of its HUD tone', () => {
    const { container } = render(Panel, { title: 'Game 1', tone: 'green', children: text('Body') });

    expect(screen.getByRole('heading', { level: 2, name: 'Game 1' }).closest('.frame')).toHaveClass('band');
    expect(styleOf(container.querySelector('.band')!)).toContain('/kit/hud_match_band.png');
    expect(styleOf(container.querySelector('.body')!)).toContain('/kit/hud_match_body.png');
    expect(screen.getByText('Body')).toBeInTheDocument();
  });
});

describe('HudCounter with the kit', () => {
  it('shows the label in the band and the value with its icon', () => {
    const { container } = render(HudCounter, { label: 'Pool', value: '10,00 €', icon: 'sym_money_bag', tone: 'green' });

    expect(screen.getByText('Pool').closest('.frame')).toHaveClass('counter-band');
    expect(screen.getByText('10,00 €')).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('src', '/kit/sym_money_bag.png');
  });
});

describe('PayoutPanel with the kit', () => {
  it('lists every payout under the sign, named by its full title', () => {
    const { container } = render(PayoutPanel, {
      title: 'Prizes of game 3',
      sign: 'Prizes',
      rows: [
        { label: 'Pool', amount: '10,00 €', highlight: true },
        { label: 'Line · Ana', amount: '2,00 €', icon: 'sym_ticket_winner' },
        { label: 'For the host', amount: '1,00 €' },
      ],
    });

    expect(screen.getByRole('heading', { name: 'Prizes of game 3' })).toBeInTheDocument();
    expect(styleOf(container.querySelector('.payout')!)).toContain('/kit/main_payout_panel.png');
    const terms = [...container.querySelectorAll('dt')].map((term) => term.textContent?.trim());
    expect(terms).toEqual(['Pool', 'Line · Ana', 'For the host']);
    expect(screen.getByText('2,00 €')).toBeInTheDocument();
    expect(container.querySelector('.highlight')).toHaveTextContent('Pool');
    expect(container.querySelector('dt img')).toHaveAttribute('src', '/kit/sym_ticket_winner.png');
  });
});

describe('Drum with the kit', () => {
  it('shows the large drum with its lights and sign', () => {
    const { container } = render(Drum, {});

    expect([...container.querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual([
      '/kit/main_lottery_drum.png',
      '/kit/main_lottery_drum_lights.png',
    ]);
    expect(container.querySelector('.sign')).toHaveTextContent('Bingo');
    expect(container.querySelector('.drum')).toHaveAttribute('aria-hidden', 'true');
  });

  it('spins the small drum only while drawing', async () => {
    const { container, rerender } = render(Drum, { size: 'small', spinning: false });
    const drum = () => container.querySelector('.small')!;
    expect(drum()).not.toHaveClass('spinning');

    await rerender({ size: 'small', spinning: true });
    expect(drum()).toHaveClass('spinning');
  });

  it('spins the large drum with the spin strip while drawing', async () => {
    const { container, rerender } = render(Drum, { spinning: false });
    const drum = () => container.querySelector('.large')!;
    expect(drum()).not.toHaveClass('spinning');
    expect(container.querySelector<HTMLElement>('.spin')?.style.backgroundImage).toContain('anim_drum_spin');

    await rerender({ spinning: true });
    expect(drum()).toHaveClass('spinning');
  });
});

describe('DrawStage with the kit', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('spins the drums for a moment after each new ball', async () => {
    vi.useFakeTimers();
    const { container, rerender } = render(DrawStage, { drawn: [5] });
    const spinning = () => container.querySelectorAll('.drum.spinning').length;
    expect(spinning()).toBe(0);

    await rerender({ drawn: [5, 42] });
    expect(spinning()).toBe(2);

    await act(() => vi.advanceTimersByTime(600));
    expect(spinning()).toBe(0);
  });

  it('spins while the host waits for a ball', async () => {
    const { container } = render(DrawStage, { drawn: [5], busy: true });
    expect(container.querySelectorAll('.drum.spinning')).toHaveLength(2);
  });
});

describe('BallEntrance with the kit', () => {
  it('rolls the ball in, then shows it, for every new ball', async () => {
    const { container, rerender } = render(BallEntrance, { number: 23 });
    const roll = container.querySelector('.roll');

    expect(roll).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.entrance')).toHaveClass('rolling');
    expect(screen.getByText('23')).toBeInTheDocument();

    await rerender({ number: 57 });
    expect(container.querySelector('.roll')).not.toBe(roll);
    expect(screen.getByText('57')).toBeInTheDocument();
  });
});
