import { render, screen } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import BallEntrance from '../../src/ui/components/BallEntrance.svelte';
import Button from '../../src/ui/components/Button.svelte';
import CardGrid from '../../src/ui/components/CardGrid.svelte';
import Drum from '../../src/ui/components/Drum.svelte';
import HudCounter from '../../src/ui/components/HudCounter.svelte';
import MoneyIcon from '../../src/ui/components/MoneyIcon.svelte';
import NeonFrame from '../../src/ui/components/NeonFrame.svelte';
import Panel from '../../src/ui/components/Panel.svelte';
import PayoutPanel from '../../src/ui/components/PayoutPanel.svelte';
import PixelIcon from '../../src/ui/components/PixelIcon.svelte';
import PixelNumber from '../../src/ui/components/PixelNumber.svelte';
import StatusBadge from '../../src/ui/components/StatusBadge.svelte';
import { detailedIconLayers, detailedIconSize } from '../../src/ui/components/detailed-icons';
import { ICON_SIZE, ICON_TONES, iconLayers, isDetailedIcon, type IconName } from '../../src/ui/components/pixel-icons';
import { digitsWidth, hasGlyphs } from '../../src/ui/components/pixel-digits';
import { layoutOf, PAPER_ROWS } from '../support/host-view';
import { text } from '../support/snippets';

const ICONS = Object.keys(ICON_TONES) as IconName[];

describe('neon frames', () => {
  it('outline a piece with a tube in its tone', () => {
    const { container } = render(NeonFrame, { tone: 'pink', fill: 'face' });
    expect(container.querySelector('.neon-frame')).toHaveClass('neon-tube', 'tone-pink', 'fill-face');
  });

  it('can be left unlit', () => {
    const { container } = render(NeonFrame, { tone: 'steel', glow: false });
    expect(container.querySelector('.neon-frame')).toHaveClass('unlit');
  });

  it('keep the panel title in a heading inside a lit frame', () => {
    const { container } = render(Panel, { title: 'Players (3)', headingLevel: 3, tone: 'green', children: text('Body') });
    expect(screen.getByRole('heading', { level: 3, name: 'Players (3)' })).toHaveClass('neon-text');
    expect(container.querySelector('.panel')).toHaveClass('tone-green');
  });

  it('give badges a role and a tone', () => {
    render(StatusBadge, { tone: 'warning', label: 'Resting' });
    expect(screen.getByRole('status')).toHaveClass('tone-gold');
  });
});

describe('arcade buttons', () => {
  it.each([
    ['primary', 'tone-green'],
    ['claim', 'tone-gold'],
    ['secondary', 'tone-steel'],
    ['danger', 'tone-pink'],
    ['info', 'tone-cyan'],
  ] as const)('give the %s button its tone', (variant, tone) => {
    render(Button, { variant, children: text('Go') });
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('button', tone);
  });

  it('show busy dots and stay disabled while busy', () => {
    const { container } = render(Button, { busy: true, children: text('Draw') });
    const button = screen.getByRole('button', { name: 'Draw' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll('.dots i')).toHaveLength(3);
  });

  it('carry a hidden pixel icon in their tone', () => {
    const { container } = render(Button, { variant: 'info', icon: 'ticket', children: text('Pick') });
    const icon = container.querySelector('svg.pixel-icon')!;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('tone-cyan');
  });
});

describe('pixel icons', () => {
  it.each(ICONS)('draws the %s icon inside its grid', (name) => {
    const layers = isDetailedIcon(name) ? detailedIconLayers(name) : iconLayers(name);
    const size = isDetailedIcon(name) ? detailedIconSize(name) : ICON_SIZE;
    expect(layers.length).toBeGreaterThan(0);
    for (const { path } of layers) {
      for (const [, x, y] of path.matchAll(/M(\d+) (\d+)/g)) {
        expect(Number(x)).toBeLessThan(size);
        expect(Number(y)).toBeLessThan(size);
      }
    }
  });

  it('draws cards, prizes, resting and settings at the detailed resolution', () => {
    for (const name of ['ticket', 'winner', 'rest', 'settings'] as const) {
      expect(isDetailedIcon(name)).toBe(true);
      expect(detailedIconSize(name)).toBeGreaterThan(ICON_SIZE);
    }
  });

  it('takes its own tone unless told otherwise', () => {
    const own = render(PixelIcon, { name: 'coin' });
    expect(own.container.querySelector('svg')).toHaveClass('tone-gold');
    const told = render(PixelIcon, { name: 'coin', tone: 'violet' });
    expect(told.container.querySelector('svg')).toHaveClass('tone-violet');
  });

  it('draws money as a coin or a bag', () => {
    const coin = render(MoneyIcon, {});
    expect(coin.container.querySelector('svg')).toHaveAttribute('data-icon', 'coin');
    const bag = render(MoneyIcon, { kind: 'bag' });
    expect(bag.container.querySelector('svg')).toHaveAttribute('data-icon', 'bag');
  });
});

describe('pixel digits for amounts', () => {
  it('cover money, counts and times, including the narrow space before the euro', () => {
    expect(hasGlyphs('12,50\u00a0€')).toBe(true);
    expect(hasGlyphs('12/90')).toBe(true);
    expect(hasGlyphs('-1,00 €')).toBe(true);
    expect(hasGlyphs('0:45')).toBe(true);
  });

  it('give narrow glyphs their own width', () => {
    expect(digitsWidth('1,0')).toBeLessThan(digitsWidth('100'));
  });

  it('draw the dollar and pound signs too', () => {
    expect(hasGlyphs('$5')).toBe(true);
    expect(hasGlyphs('£5')).toBe(true);
  });

  it('fall back to the pixel font for characters without a glyph', () => {
    const { container } = render(PixelNumber, { value: '¥5' });
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('.pixel-fallback')).toHaveTextContent('¥5');
  });

  it('show counter values in pixel digits that stay readable', () => {
    const { container } = render(HudCounter, { label: 'Pool', value: '12,50 €', icon: 'bag', tone: 'green' });
    expect(container.querySelector('.hud-counter')).toHaveClass('tone-green');
    expect(container.querySelector('.value svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('12,50 €')).toBeInTheDocument();
  });
});

describe('own pieces on each screen', () => {
  it('shows prizes on the marquee with its icons', () => {
    const { container } = render(PayoutPanel, {
      title: 'Prizes of game 1',
      sign: 'Prizes',
      sections: [{ rows: [{ label: 'Line', amount: '3,00 €', icon: 'winner', highlight: true }] }],
    });
    expect(screen.getByRole('heading', { name: 'Prizes of game 1' })).toBeInTheDocument();
    expect(container.querySelector('.payout .marquee')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.row.highlight svg')).toHaveAttribute('data-icon', 'winner');
  });

  it('marks numbers with the neon dauber', () => {
    const { container } = render(CardGrid, { layout: layoutOf(PAPER_ROWS), label: 'Card 61', marks: [3, 25] });
    expect(container.querySelectorAll('.cell.marked svg.dauber')).toHaveLength(2);
    expect(container.querySelector('.dauber')).toHaveAttribute('data-icon', 'mark');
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

describe('same look in every build', () => {
  it('never reads art from outside the site', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).not.toMatch(/lottery-keno|\$kit|kit-pieces|VITE_ASSET_KIT/);
  });

  it('uses no image elements for its pieces', () => {
    const { container } = render(HudCounter, { label: 'Balls', value: '12/90', icon: 'ball' });
    render(PayoutPanel, { title: 'Prizes', sign: 'Prizes', sections: [{ rows: [{ label: 'Pool', amount: '5,00 €', icon: 'coin' }] }] });
    expect(container.ownerDocument.querySelector('img')).toBeNull();
  });
});
