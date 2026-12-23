<script lang="ts">
  import type { NumberDraws } from '../../../domain/session-stats';
  import { m } from '../../../paraglide/messages';
  import type { ComponentProps } from 'svelte';
  import Ball from '../Ball.svelte';

  interface Props {
    numbers: readonly NumberDraws[];
    label: string;
    ballSize?: ComponentProps<typeof Ball>['size'];
    oneRow?: boolean;
  }

  let { numbers, label, ballSize, oneRow = false }: Props = $props();
</script>

<figure class={["number-draws", { "one-row": oneRow }]} style:--columns={numbers.length}>
  <figcaption>{label}</figcaption>
  <ul>
    {#each numbers as entry (entry.number)}
      <li>
        <Ball number={entry.number} size={ballSize} />
        <span class="draws">{m.stats_draws({ count: entry.draws })}</span>
      </li>
    {/each}
  </ul>
</figure>

<style>
  .number-draws {
    display: grid;
    gap: var(--space-2);
    margin: 0;
  }

  figcaption {
    color: var(--text-muted);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .one-row ul {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  }

  .one-row li {
    grid-template-columns: minmax(0, 1fr);
  }

  .one-row li :global(.ball) {
    width: min(100%, var(--size));
    height: auto;
    aspect-ratio: 1;
  }

  li {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
  }

  .draws {
    color: var(--text-strong);
    font-size: var(--text-s);
    font-variant-numeric: tabular-nums;
  }
</style>
