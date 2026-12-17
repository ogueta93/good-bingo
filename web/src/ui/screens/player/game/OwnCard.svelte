<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { CardClaim } from '../../../../domain/claim-outcomes';
  import type { ClaimStatus } from '../../../../lib/protocol/ClaimStatus';
  import type { OwnCardView } from '../../../../lib/protocol/OwnCardView';
  import CardGrid from '../../../components/CardGrid.svelte';
  import KitIcon from '../../../components/KitIcon.svelte';
  import StatusBadge from '../../../components/StatusBadge.svelte';
  import { figureName } from '../../shared/figure-names';

  interface Props {
    card: OwnCardView;
    claims?: readonly CardClaim[];
    muted?: boolean;
    notice?: string | null;
    onnumber?: (number: number) => void;
    actions?: Snippet;
  }

  let { card, claims = [], muted = false, notice = null, onnumber, actions }: Props = $props();

  const TONES = { pending: 'warning', rejected: 'error', discarded: 'neutral', won: 'ok' } as const;
  const LABELS: Record<ClaimStatus, (figure: string) => string> = {
    pending: (figure) => m.claim_state_pending({ figure }),
    rejected: (figure) => m.claim_state_rejected({ figure }),
    discarded: (figure) => m.claim_state_discarded({ figure }),
    won: (figure) => m.claim_state_won({ figure }),
  };

  const label = $derived(m.player_card_label({ card: card.id }));
  const won = $derived(claims.some((claim) => claim.status === 'won'));
</script>

<article class={['own-card', { muted, won }]} id="card-{card.id}" aria-label={label}>
  <header class="head">
    <h3 class="title">
      {#if won}<KitIcon name="sym_ticket_winner" />{/if}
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
  </header>

  {#if claims.length > 0}
    <ul class="claims">
      {#each claims as claim (claim.figure + claim.status)}
        <li><StatusBadge tone={TONES[claim.status]} label={LABELS[claim.status](figureName(claim.figure))} /></li>
      {/each}
    </ul>
  {/if}

  <CardGrid layout={card.layout} {label} marks={card.marks} onnumber={card.onPaper ? undefined : onnumber} />

  {#if notice}
    <p class="notice" role="status">{notice}</p>
  {/if}

  {#if actions}
    <div class="actions">
      {@render actions()}
    </div>
  {/if}
</article>

<style>
  .own-card {
    display: grid;
    gap: var(--space-2);
    scroll-margin-top: var(--space-6);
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
    .own-card > :global(.card) {
      margin-inline: calc(-1 * var(--space-4));
    }
  }

  .muted :global(.card) {
    opacity: 0.6;
  }

  .claims {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding: 0;
    list-style: none;
  }

  .notice {
    color: var(--warning);
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
