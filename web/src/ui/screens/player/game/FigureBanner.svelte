<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { lastAnnouncement, type FigureAnnouncement } from '../../../../domain/claim-outcomes';
  import { nicknameOf } from '../../../../domain/nickname';
  import KitFrame from '../../../components/KitFrame.svelte';
  import KitIcon from '../../../components/KitIcon.svelte';
  import { player } from '../player-context';

  const context = player();
  const announcement = $derived(lastAnnouncement(context.view));

  function text({ figure, won, winners }: FigureAnnouncement): string {
    if (won) {
      return figure === 'line' ? m.you_won_line() : m.you_won_bingo();
    }
    const names = winners
      .map((claim) => m.winner_entry({ nickname: nicknameOf(context.view, claim.player), card: claim.card }))
      .join(', ');
    return figure === 'line' ? m.others_won_line({ winners: names }) : m.others_won_bingo({ winners: names });
  }
</script>

<div class="live" aria-live="polite">
  {#if announcement}
    <KitFrame tone={announcement.won ? 'green' : 'orange'} class="figure-banner">
      <KitIcon name="sym_ticket_winner" />
      <p>{text(announcement)}</p>
    </KitFrame>
  {/if}
</div>

<style>
  .live:empty {
    display: none;
  }

  :global(.figure-banner) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--plate-ink);
    font-weight: 700;
  }
</style>
