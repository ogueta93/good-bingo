<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../paraglide/messages';
  import { BALL_SHOWN_MS } from '../../lib/protocol/ballTiming';

  interface Props {
    intervalSeconds: number;
    nextDrawAt: number;
    drawnCount: number;
  }

  let { intervalSeconds, nextDrawAt, drawnCount }: Props = $props();

  const initialRemaining = untrack(() =>
    Math.min(Math.max(nextDrawAt - Date.now(), 0), BALL_SHOWN_MS + intervalSeconds * 1000),
  );
  let deadline = $state(Date.now() + initialRemaining);
  let now = $state(Date.now());
  let firstDeadline = true;
  let ballShownAt = 0;
  let previousCount = untrack(() => drawnCount);

  $effect.pre(() => {
    const count = drawnCount;
    if (count > previousCount) ballShownAt = Date.now() + BALL_SHOWN_MS;
    previousCount = count;
  });

  $effect(() => {
    void nextDrawAt;
    const interval = intervalSeconds;
    if (firstDeadline) {
      firstDeadline = false;
      return;
    }
    const reset = Date.now();
    now = reset;
    deadline = Math.max(reset, ballShownAt) + interval * 1000;
  });

  $effect(() => {
    const ticker = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(ticker);
  });

  const started = $derived(now >= deadline - intervalSeconds * 1000);
  const seconds = $derived(started ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0);
</script>

<span class="countdown" role="timer" aria-label={m.countdown_label({ seconds })}>{seconds}</span>

<style>
  .countdown {
    display: inline-grid;
    place-items: center;
    min-width: 2.5rem;
    min-height: 2.5rem;
    border: var(--border-width) solid var(--accent);
    border-radius: 50%;
    color: var(--text-strong);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
</style>
