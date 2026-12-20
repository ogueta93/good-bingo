<script lang="ts">
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import { m } from '../../../paraglide/messages';
  import Ball from '../../components/Ball.svelte';

  interface Props {
    balls: readonly number[];
    slots: number;
  }

  let { balls, slots }: Props = $props();

  const MOVE_MS = 350;
  const motion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : MOVE_MS;
</script>

<section class="rack" aria-label={m.display_recent_balls()} style:--slots={slots}>
  <p class="caption" aria-hidden="true">{m.display_recent_balls()}</p>
  <ol class="tray">
    {#each balls as number (number)}
      <li animate:flip={{ duration: motion }} in:fly={{ x: -60, duration: motion }}>
        <Ball {number} />
      </li>
    {/each}
  </ol>
</section>

<style>
  .rack {
    display: grid;
    gap: var(--space-1);
  }

  .caption {
    margin: 0;
    color: var(--text-muted);
    font-family: var(--font-pixel);
    font-size: clamp(var(--text-xs, 0.75rem), 0.9vw, var(--text-s));
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .tray {
    display: grid;
    grid-template-columns: repeat(var(--slots), minmax(0, 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-2);
    list-style: none;
    background: var(--ink-900);
    box-shadow:
      inset 0 0 0 var(--px) var(--ink-700),
      inset 0 calc(3 * var(--px)) 0 rgb(0 0 0 / 45%),
      0 0 0 calc(2 * var(--px)) var(--neon-violet-deep);
  }

  li {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    container-type: inline-size;
  }

  li :global(.ball.l) {
    --size: 100cqi;
  }
</style>
