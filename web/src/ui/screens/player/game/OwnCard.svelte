<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { CardClaim } from '../../../../domain/claim-outcomes';
  import type { ClaimStatus } from '../../../../lib/protocol/ClaimStatus';
  import type { OwnCardView } from '../../../../lib/protocol/OwnCardView';
  import type { CardStyle } from '../../../../lib/protocol/CardStyle';
  import CardGrid from '../../../components/CardGrid.svelte';
  import PixelIcon from '../../../components/PixelIcon.svelte';
  import StatusBadge from '../../../components/StatusBadge.svelte';
  import { figureName } from '../../shared/figure-names';

  interface Props {
    card: OwnCardView;
    claims?: readonly CardClaim[];
    muted?: boolean;
    notice?: string | null;
    onnumber?: (number: number) => void;
    aside?: Snippet;
    cardStyle?: CardStyle;
    compact?: boolean;
    bleed?: boolean;
    toGo?: number | null;
    won?: boolean;
  }

  let {
    card,
    claims = [],
    muted = false,
    notice = null,
    onnumber,
    aside,
    cardStyle,
    compact = false,
    bleed = true,
    toGo = null,
    won = false,
  }: Props = $props();

  const TONES = { pending: 'warning', rejected: 'error', discarded: 'neutral', won: 'ok' } as const;
  const LABELS: Record<ClaimStatus, (figure: string) => string> = {
    pending: (figure) => m.claim_state_pending({ figure }),
    rejected: (figure) => m.claim_state_rejected({ figure }),
    discarded: (figure) => m.claim_state_discarded({ figure }),
    won: (figure) => m.claim_state_won({ figure }),
  };

  const label = $derived(m.player_card_label({ card: card.id }));
</script>

<article class={['own-card', { muted, won, bleed }]} id="card-{card.id}" aria-label={label}>
  <header class="head">
    <h3 class="title">
      {#if won}<PixelIcon name="winner" />{/if}
      {label}
    </h3>
    {#if card.series !== null}
      <span class="series">{m.card_series({ series: card.series })}</span>
    {/if}
    {#if card.onPaper}
      <span class="paper">{m.paper_card_label()}</span>
    {/if}
    {#if muted}
      <span class="paper">{m.card_not_playing()}</span>
    {/if}
    <div class="aside">
      {#if toGo !== null}
        <span class={['to-go', { done: toGo === 0, close: toGo === 1 }]}>
          {toGo === 0 ? m.to_go_done() : m.to_go({ count: toGo })}
        </span>
      {/if}
      {#if aside}{@render aside()}{/if}
    </div>
  </header>

  <div class="grid">
    <CardGrid layout={card.layout} {label} marks={card.marks} onnumber={card.onPaper ? undefined : onnumber} {cardStyle} {compact} touchSized />
    {#if claims.length > 0}
      <ul class="claims">
        {#each claims as claim (claim.id)}
          <li><StatusBadge tone={TONES[claim.status]} label={LABELS[claim.status](figureName(claim.figure))} /></li>
        {/each}
      </ul>
    {/if}
  </div>

  {#if notice}
    <p class="notice" role="status">{notice}</p>
  {/if}
</article>

<style>
  .own-card {
    display: grid;
    gap: var(--space-2);
    scroll-margin-top: calc(var(--bar-height, 4rem) + var(--space-3));
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
  }

  .title {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    font-family: var(--font-pixel);
    font-size: var(--text-m);
  }

  .series,
  .paper {
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  @media (max-width: 30rem) {
    .bleed > .grid {
      margin-inline: calc(-1 * var(--space-4));
    }
  }

  .muted :global(.card-frame) {
    opacity: 0.6;
  }

  .grid {
    position: relative;
    min-width: 0;
  }

  .claims {
    position: absolute;
    top: 0;
    left: 50%;
    z-index: 2;
    display: flex;
    gap: var(--space-1);
    max-width: calc(100% - 2 * var(--space-2));
    margin: 0;
    padding: 0;
    list-style: none;
    transform: translate(-50%, -50%);
    filter: drop-shadow(0 0 calc(3 * var(--px)) var(--ink-900));
    pointer-events: none;
  }

  .claims li {
    min-width: 0;
    white-space: nowrap;
  }

  .notice {
    color: var(--warning);
    font-weight: 700;
  }

  .head {
    align-items: center;
  }

  .aside {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-left: auto;
  }

  .to-go {
    padding: var(--space-1) var(--space-2);
    border: var(--px) solid var(--neon-cyan);
    color: var(--neon-cyan);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    white-space: nowrap;
  }

  .to-go.close {
    border-color: var(--neon-gold);
    color: var(--neon-gold);
  }

  .to-go.done {
    border-color: var(--neon-gold);
    background: var(--neon-gold);
    color: var(--ink-900);
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .own-card {
      gap: var(--space-1);
    }

    .head {
      flex-wrap: nowrap;
      column-gap: var(--space-2);
    }

    .title {
      font-size: var(--text-s);
      white-space: nowrap;
    }

    .series,
    .paper {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .to-go {
      padding: 2px var(--space-1);
    }
  }
</style>
