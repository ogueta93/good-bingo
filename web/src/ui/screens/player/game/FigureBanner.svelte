<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { lastAnnouncement, type FigureAnnouncement } from '../../../../domain/claim-outcomes';
  import { nicknameOf } from '../../../../domain/nickname';
  import NeonFrame from '../../../components/NeonFrame.svelte';
  import PixelIcon from '../../../components/PixelIcon.svelte';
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
    <NeonFrame tone={announcement.won ? 'green' : 'gold'} fill="face" class="figure-banner">
      <PixelIcon name="winner" tone={announcement.won ? 'gold' : 'pink'} />
      <p>{text(announcement)}</p>
    </NeonFrame>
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
    padding: var(--space-2) var(--space-3);
    font-family: var(--font-pixel);
    font-weight: 700;
  }
</style>
