import { cleanup, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import { m } from '../../src/paraglide/messages';
import '../../src/ui/styles/global.css';
import { renderApp } from '../support/app';
import { access } from '../support/fakes';

const STORED = ['ABC234', 'ABC235', 'ABC236'].map((gameCode) => access({ gameCode, token: gameCode }));

const overflow = () => document.documentElement.scrollHeight - window.innerHeight;

describe('entry screen', () => {
  afterEach(async () => {
    cleanup();
    await page.viewport(1280, 720);
  });

  it.each([
    [360, 640],
    [390, 844],
    [640, 360],
    [844, 390],
    [768, 1024],
    [1024, 600],
    [1920, 1080],
  ])('fits at %i×%i in every mode, with stored sessions', async (width, height) => {
    await page.viewport(width, height);
    renderApp({ name: 'entry', notice: null }, STORED);
    await document.fonts.ready;

    for (const mode of [m.mode_play(), m.mode_create(), m.mode_display(), m.mode_host()]) {
      screen.getByRole('radio', { name: mode }).click();
      await tick();
      expect(overflow(), mode).toBeLessThanOrEqual(0);
      expect(document.documentElement.scrollWidth, mode).toBeLessThanOrEqual(width);
    }
  });
});
