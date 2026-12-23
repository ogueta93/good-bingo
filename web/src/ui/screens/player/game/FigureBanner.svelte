<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { lastAnnouncement, type FigureAnnouncement } from '../../../../domain/claim-outcomes';
  import { nicknameOf } from '../../../../domain/nickname';
  import Button from '../../../components/Button.svelte';
  import NeonFrame from '../../../components/NeonFrame.svelte';
  import PixelIcon from '../../../components/PixelIcon.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { storedText } from '../../../stored-choice.svelte';
  import { player } from '../player-context';

  const context = player();
  const announcement = $derived(lastAnnouncement(context.view));
  const announcementKey = $derived(
    announcement && `${context.view.public.gameCode}:${context.view.public.game.number}:${announcement.figure}:${announcement.winners.map((claim) => claim.id).join(',')}`,
  );
  const dismissed = storedText('good-bingo.dismissed-announcement');

  function text({ figure, won, winners, prizeCents }: FigureAnnouncement): string {
    if (won) {
      const amount = formatMoney(prizeCents, locale.current);
      return figure === 'line' ? m.you_won_line({ amount }) : m.you_won_bingo({ amount });
    }
    const names = winners
      .map((claim) => m.winner_entry({ nickname: nicknameOf(context.view, claim.player), card: claim.card }))
      .join(', ');
    return figure === 'line' ? m.others_won_line({ winners: names }) : m.others_won_bingo({ winners: names });
  }
</script>

<div class="live" aria-live="polite">
  {#if announcement && announcementKey !== dismissed.current}
    <NeonFrame tone={announcement.won ? 'green' : 'gold'} fill="face" class="figure-banner">
      <PixelIcon name="winner" tone={announcement.won ? 'gold' : 'pink'} />
      <p>{text(announcement)}</p>
      <Button variant="secondary" size="small" icon="cross" iconOnly onclick={() => (dismissed.current = announcementKey ?? '')}>
        {m.close_button()}
      </Button>
    </NeonFrame>
  {/if}
</div>

<style>
  .live {
    width: min(40rem, calc(100% - 2 * var(--space-4)));
    margin: 0 auto;
  }

  .live:empty {
    display: none;
  }

  :global(.figure-banner) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    filter: drop-shadow(0 0 calc(3 * var(--px)) var(--ink-900));
    font-family: var(--font-pixel);
    font-weight: 700;
  }

  :global(.figure-banner) p {
    flex: 1;
    margin: 0;
  }
</style>
