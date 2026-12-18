import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import BallEntrance from '../../src/ui/components/BallEntrance.svelte';
import Button from '../../src/ui/components/Button.svelte';
import Drum from '../../src/ui/components/Drum.svelte';
import HudCounter from '../../src/ui/components/HudCounter.svelte';
import KitFrame from '../../src/ui/components/KitFrame.svelte';
import Panel from '../../src/ui/components/Panel.svelte';
import PayoutPanel from '../../src/ui/components/PayoutPanel.svelte';
import StatusBadge from '../../src/ui/components/StatusBadge.svelte';
import { text } from '../support/snippets';

describe('look without the kit', () => {
  it('draws frames with CSS in the tone of the piece', () => {
    const { container } = render(KitFrame, { piece: 'btn_draw', tone: 'green' });
    const frame = container.querySelector('.frame')!;

    expect(frame).toHaveClass('frame-css', 'tone-green');
    expect(frame.getAttribute('style') ?? '').toBe('');
  });

  it.each([
    ['primary', 'tone-green'],
    ['claim', 'tone-orange'],
    ['secondary', 'tone-gray'],
    ['danger', 'tone-pink'],
    ['info', 'tone-blue'],
  ] as const)('keeps the tone of the %s button', (variant, tone) => {
    render(Button, { variant, children: text('Go') });

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('frame-css', tone, 'plate-text');
  });

  it('keeps the panel title in a heading', () => {
    render(Panel, { title: 'Players (3)', headingLevel: 3, children: text('Body') });

    expect(screen.getByRole('heading', { level: 3, name: 'Players (3)' })).toBeInTheDocument();
  });

  it('shows counters, payouts and badges without kit images', () => {
    const counter = render(HudCounter, { label: 'Balls', value: '12/90', icon: 'sym_ball_blank' });
    expect(screen.getByText('12/90')).toBeInTheDocument();
    expect(counter.container.querySelector('img')).toBeNull();

    const payout = render(PayoutPanel, { title: 'Prizes of game 1', sign: 'Prizes', rows: [{ label: 'Pool', amount: '5,00 €' }] });
    expect(screen.getByRole('heading', { name: 'Prizes of game 1' })).toBeInTheDocument();
    expect(payout.container.querySelector('.payout')).toHaveClass('frame-css');

    render(StatusBadge, { tone: 'ok', label: 'Online' });
    expect(screen.getByRole('status')).toHaveTextContent('Online');
  });

  it('still shows the site\'s own drum', () => {
    const large = render(Drum, {});
    const small = render(Drum, { size: 'small' });

    expect(large.container.querySelector('svg.drum.large')).toBeInTheDocument();
    expect(small.container.querySelector('svg.drum.small')).toBeInTheDocument();
  });

  it('shows a new ball at once, without the roll', () => {
    const { container } = render(BallEntrance, { number: 42 });

    expect(container.querySelector('.roll')).toBeNull();
    expect(container.querySelector('.entrance')).not.toHaveClass('rolling');
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});
