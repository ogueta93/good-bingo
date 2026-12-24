import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { m } from '../../src/paraglide/messages';
import Carousel from '../../src/ui/components/Carousel.svelte';
import CheckField from '../../src/ui/components/CheckField.svelte';
import HudCounter from '../../src/ui/components/HudCounter.svelte';
import StatStrip from '../../src/ui/components/StatStrip.svelte';

const slide = createRawSnippet((item: () => string) => ({ render: () => `<p>${item()}</p>` }));

function renderCarousel(items: string[], holdPosition = false) {
  return render(Carousel<string>, { label: 'Cards', items, key: (item: string) => item, slide, holdPosition });
}

function shownSlide(): string | null {
  const shown = screen.getAllByRole('group', { hidden: true }).find((group) => group.getAttribute('aria-hidden') === 'false');
  return shown?.textContent ?? null;
}

describe('HudCounter', () => {
  it('shows its label and value', () => {
    render(HudCounter, { label: 'Pool', value: '4,00 €' });
    expect(screen.getByText('Pool')).toBeInTheDocument();
    expect(screen.getByText('4,00 €')).toBeInTheDocument();
  });

  it('stamps a spent counter and dims it', () => {
    const { container } = render(HudCounter, { label: 'Line', value: '0,80 €', spent: 'Claimed' });
    expect(screen.getByText('Claimed')).toBeInTheDocument();
    expect(container.querySelector('.hud-counter')).toHaveClass('spent');
  });

  it('shows a badge only when given one', async () => {
    const { container, rerender } = render(HudCounter, { label: 'Pool', value: '4,00 €', badge: '+1,50 €' });
    expect(screen.getByText('+1,50 €')).toBeInTheDocument();
    await rerender({ badge: null });
    expect(container.querySelector('.badge')).toBeNull();
  });
});

describe('StatStrip', () => {
  it('lists every figure with its label, value and badge', () => {
    render(StatStrip, {
      stats: [
        { label: 'Cards', value: 3, tone: 'cyan', icon: 'ticket' },
        { label: 'Pool', value: '3,00 €', tone: 'gold', icon: 'bag', badge: '+0,50 €' },
      ],
    });
    const terms = screen.getAllByRole('term').map((term) => term.textContent);
    expect(terms).toEqual(['Cards', 'Pool']);
    expect(screen.getByText('3,00 €')).toBeInTheDocument();
    expect(screen.getByText('+0,50 €')).toBeInTheDocument();
  });
});

describe('CheckField', () => {
  it('toggles its value and describes it with the hint', async () => {
    const user = userEvent.setup();
    render(CheckField, { id: 'rounding', label: 'Rounding', hint: 'Prizes go down to 5 cents', checked: false });
    const box = screen.getByRole('checkbox', { name: 'Rounding' });
    expect(box).not.toBeChecked();
    expect(box).toHaveAccessibleDescription('Prizes go down to 5 cents');
    await user.click(box);
    expect(box).toBeChecked();
  });
});

describe('Carousel', () => {
  it('shows one slide at a time and moves with its buttons', async () => {
    const user = userEvent.setup();
    renderCarousel(['A', 'B', 'C']);
    expect(shownSlide()).toBe('A');
    expect(screen.getByText(m.carousel_position({ index: 1, total: 3 }), { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.carousel_previous() })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: m.carousel_next() }));
    expect(shownSlide()).toBe('B');
    expect(screen.getByText(m.carousel_position({ index: 2, total: 3 }), { selector: 'p' })).toBeInTheDocument();
  });

  it('follows the shown card when the items are reordered', async () => {
    const user = userEvent.setup();
    const view = renderCarousel(['A', 'B', 'C']);
    await user.click(screen.getByRole('button', { name: m.carousel_next() }));

    await view.rerender({ items: ['B', 'C', 'A'] });
    expect(shownSlide()).toBe('B');
    expect(screen.getByText(m.carousel_position({ index: 1, total: 3 }), { selector: 'p' })).toBeInTheDocument();
  });

  it('keeps its position when told to hold it', async () => {
    const user = userEvent.setup();
    const view = renderCarousel(['A', 'B', 'C'], true);
    await user.click(screen.getByRole('button', { name: m.carousel_next() }));

    await view.rerender({ items: ['C', 'A', 'B'] });
    expect(shownSlide()).toBe('A');
    expect(screen.getByText(m.carousel_position({ index: 2, total: 3 }), { selector: 'p' })).toBeInTheDocument();
  });

  it('leaves a swipe alone when the items did not change', async () => {
    const view = renderCarousel(['A', 'B', 'C'], true);
    const track = view.container.querySelector('.track')!;
    track.scrollLeft = 41;
    await view.rerender({ items: ['A', 'B', 'C'] });
    expect(track.scrollLeft).toBe(41);
  });

  it('has no buttons with a single slide', () => {
    renderCarousel(['A']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
