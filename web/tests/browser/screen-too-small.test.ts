import { cleanup, render, screen } from '@testing-library/svelte';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { m } from '../../src/paraglide/messages';
import ScreenTooSmall from '../../src/ui/screens/display/ScreenTooSmall.svelte';
import { servicesContext, type Services } from '../../src/ui/services';

const FULLSCREEN: Services['fullscreen'] = {
  available: true,
  active: false,
  toggle: async () => {},
  onChange: () => () => {},
};

function renderNotice(onleave = () => {}) {
  render(ScreenTooSmall, {
    props: { onleave },
    context: servicesContext({ fullscreen: FULLSCREEN } as Services),
  });
  return document.querySelector<HTMLElement>('.too-small')!;
}

const shown = (notice: HTMLElement) => getComputedStyle(notice).display !== 'none';

describe('screen too small for TV mode', () => {
  afterEach(async () => {
    cleanup();
    await page.viewport(1280, 720);
  });

  it.each([
    [1023, 600],
    [1024, 599],
    [740, 360],
    [768, 1024],
  ])('covers the display at %i×%i', async (width, height) => {
    await page.viewport(width, height);
    expect(shown(renderNotice())).toBe(true);
  });

  it.each([
    [1024, 600],
    [1280, 720],
    [1920, 1080],
  ])('stays hidden at %i×%i in landscape', async (width, height) => {
    await page.viewport(width, height);
    expect(shown(renderNotice())).toBe(false);
  });

  it('offers a labelled fullscreen button and leaving TV mode', async () => {
    await page.viewport(740, 360);
    const onleave = vi.fn();
    renderNotice(onleave);

    expect(screen.getByRole('button', { name: m.fullscreen_enter_button() }).textContent).toContain(m.fullscreen_enter_button());
    screen.getByRole('button', { name: m.display_leave_button() }).click();
    expect(onleave).toHaveBeenCalledOnce();
  });
});
