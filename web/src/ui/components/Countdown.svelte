<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../paraglide/messages';

  interface Props {
    intervalSeconds: number;
    nextDrawAt: number;
  }

  let { intervalSeconds, nextDrawAt }: Props = $props();

  const initialRemaining = untrack(() =>
    Math.min(Math.max(nextDrawAt - Date.now(), 0), intervalSeconds * 1000),
  );
  let deadline = $state(Date.now() + initialRemaining);
  let now = $state(Date.now());
  let firstDeadline = true;

  $effect(() => {
    void nextDrawAt;
    const interval = intervalSeconds;
    if (firstDeadline) {
      firstDeadline = false;
      return;
    }
    deadline = Date.now() + interval * 1000;
  });

  $effect(() => {
    const ticker = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(ticker);
  });

  const seconds = $derived(Math.max(0, Math.ceil((deadline - now) / 1000)));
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
