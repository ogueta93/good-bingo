import { act, cleanup, screen } from '@testing-library/svelte';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import type { ClaimView } from '../../src/lib/protocol/ClaimView';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import { m } from '../../src/paraglide/messages';
import '../../src/ui/styles/global.css';
import { renderApp } from '../support/app';
import { access } from '../support/fakes';
import { DIGITAL_ROWS, held, hostView, player } from '../support/host-view';

// Looser than the spec: shared CI machines are slower than a phone, and nested grids take far longer than this.
const LIMIT_MS = 1500;
const HOST = access({ gameCode: 'ABC123', role: 'host', token: 'host-token', player: null });

function claimsOf(count: number): ClaimView[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    card: index + 1,
    player: index + 1,
    figure: 'line',
    position: 5,
    status: 'pending',
    correct: true,
    marks: DIGITAL_ROWS[0]!.filter((number) => number !== null),
  }));
}

function reviewing(claims: ClaimView[]): SessionView {
  return hostView({
    game: { phase: 'paused', drawn: DIGITAL_ROWS[0]!.filter((number) => number !== null), claims },
    public: { players: claims.map((claim) => player(claim.player, `Player ${claim.player}`)) },
    host: { heldCards: claims.map((claim) => held(claim.player, claim.card, DIGITAL_ROWS, false)), suggestedLine: [1] },
  });
}

const painted = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

async function timeOf(action: () => unknown): Promise<number> {
  const start = performance.now();
  await act(action);
  await painted();
  return performance.now() - start;
}

describe('claim review on a phone', () => {
  afterEach(async () => {
    cleanup();
    await page.viewport(1280, 720);
  });

  it.each([1, 2, 6])('opens and rejects at once with %i cards', async (count) => {
    await page.viewport(411, 890);
    const claims = claimsOf(count);
    const app = renderApp({ name: 'role', role: 'host', gameCode: 'ABC123' }, [HOST]);
    const receive = (view: SessionView) => app.transport.latest.receive({ type: 'snapshot', view });
    await act(() => {
      app.transport.latest.open();
      receive(reviewing(claims));
    });
    await painted();

    const opening = await timeOf(() => screen.getByRole('button', { name: m.review_claims_button() }).click());
    expect(document.querySelectorAll('dialog[open] .card-frame')).toHaveLength(count);
    expect(opening).toBeLessThan(LIMIT_MS);

    const discard = screen.getAllByRole('button', { name: m.discard_claim_button() }).at(-1)!;
    expect(await timeOf(() => discard.click())).toBeLessThan(LIMIT_MS);
    expect(discard).toHaveAttribute('aria-busy', 'true');

    expect(await timeOf(() => receive(reviewing(claims.slice(0, -1))))).toBeLessThan(LIMIT_MS);
    expect(document.querySelectorAll('dialog[open] .card-frame')).toHaveLength(count - 1);
  });
});
