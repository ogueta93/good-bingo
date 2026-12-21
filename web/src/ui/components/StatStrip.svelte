<script lang="ts" module>
  import type { NeonTone } from './NeonFrame.svelte';
  import type { IconName } from './pixel-icons';

  export interface Stat {
    readonly label: string;
    readonly value: string | number;
    readonly tone: NeonTone;
    readonly icon?: IconName;
    readonly badge?: string | null;
  }
</script>

<script lang="ts">
  import NeonFrame from './NeonFrame.svelte';
  import PixelIcon from './PixelIcon.svelte';

  interface Props {
    stats: readonly Stat[];
    columns?: number;
  }

  let { stats, columns = 3 }: Props = $props();
</script>

<NeonFrame tone="violet" fill="dark" as="dl" class="stat-strip" style="--columns: {columns}">
  {#each stats as stat (stat.label)}
    <div class={['stat', `tone-${stat.tone}`]}>
      <dt>{stat.label}</dt>
      <dd>
        {#if stat.icon}<PixelIcon name={stat.icon} tone={stat.tone} />{/if}
        <span class="value">{stat.value}</span>
      </dd>
      {#if stat.badge}<dd class="badge">{stat.badge}</dd>{/if}
    </div>
  {/each}
</NeonFrame>

<style>
  :global(.stat-strip) {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: var(--px);
    margin: 0;
    background: var(--neon-violet-deep);
  }

  .stat {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-2) var(--space-1);
    container-type: inline-size;
    background:
      repeating-linear-gradient(0deg, rgb(255 255 255 / 3%) 0 var(--px), transparent var(--px) calc(2 * var(--px))),
      var(--ink-900);
  }

  dt {
    max-width: 100%;
    overflow: hidden;
    color: var(--tone);
    font-family: var(--font-pixel);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .stat:has(.badge) {
    position: relative;
  }

  dd.badge {
    position: absolute;
    bottom: 0;
    left: 50%;
    z-index: 1;
    max-width: 100%;
    overflow: hidden;
    translate: -50% 50%;
    padding: 0 var(--space-1);
    border: var(--px) solid var(--neon-gold);
    border-radius: 999px;
    background: var(--ink-900);
    color: var(--gold-300);
    font-family: var(--font-pixel);
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  dd {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0;
  }

  dd :global(.pixel-icon) {
    width: 1.25rem;
    height: 1.25rem;
  }

  .value {
    color: var(--tone);
    font-family: var(--font-digits);
    font-size: clamp(1.125rem, 36cqi, 1.625rem);
    line-height: 1;
    text-shadow: 0 0 calc(3 * var(--px)) var(--tone-glow);
    white-space: nowrap;
  }

  @container (max-width: 4rem) {
    dd :global(.pixel-icon) {
      display: none;
    }
  }
</style>
