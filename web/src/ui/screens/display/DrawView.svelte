<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { TOTAL_BALLS } from '../../../domain/host-controls';
  import Countdown from '../../components/Countdown.svelte';
  import HudCounter from '../../components/HudCounter.svelte';
  import NumberBoard from '../../components/NumberBoard.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import DrawStage from '../shared/DrawStage.svelte';
  import LiveStandings from './LiveStandings.svelte';
  import WinningCards from './WinningCards.svelte';

  interface Props {
    view: SessionView;
    controls?: Snippet;
  }

  let { view, controls }: Props = $props();

  const game = $derived(view.public.game);
  const autoDraw = $derived(view.public.autoDraw);
</script>

<div class="draw">
  <div class="board">
    <NumberBoard drawn={game.drawn} />
  </div>
  <div class="stage">
    {@render controls?.()}
    <DrawStage drawn={game.drawn} featured />
    <div class="counters">
      <HudCounter icon="sym_ball_blank" label={m.hud_balls()} value={`${game.drawn.length}/${TOTAL_BALLS}`} />
      <HudCounter icon="sym_money_bag" tone="green" label={m.hud_pool()} value={formatMoney(game.prizePoolCents, locale.current)} />
    </div>
    {#if game.phase === 'paused'}
      <p class="notice">{m.paused_notice()}</p>
    {:else if autoDraw.intervalSeconds !== null && autoDraw.nextDrawAt !== null}
      <p class="countdown">
        <Countdown intervalSeconds={autoDraw.intervalSeconds} nextDrawAt={autoDraw.nextDrawAt} />
      </p>
    {/if}
    <WinningCards {view} />
  </div>
  <div class="standings">
    <LiveStandings {view} />
  </div>
</div>

<style>
  .draw {
    display: grid;
    grid-template-areas: 'board' 'stage' 'standings';
    gap: var(--space-4);
  }

  .board {
    grid-area: board;
    min-width: 0;
  }

  .stage {
    display: grid;
    grid-area: stage;
    align-content: start;
    gap: var(--space-4);
    min-width: 0;
  }

  .standings {
    grid-area: standings;
    min-width: 0;
  }

  .counters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .notice {
    color: var(--warning);
    font-family: var(--font-pixel);
    font-size: var(--text-xl);
    font-weight: 700;
  }

  .countdown {
    font-size: var(--text-l);
  }

  @media (min-width: 64rem) and (orientation: landscape) {
    .draw {
      grid-template-areas: 'standings board stage';
      grid-template-columns: minmax(12rem, 17rem) auto minmax(0, 1fr);
      align-items: start;
    }

    .board {
      width: min(
        calc((100dvh - 8rem) * 1.05),
        calc(100vw - 40rem),
        calc(100vw - 23rem - 120 * var(--art-px))
      );
    }

    .standings {
      position: sticky;
      top: var(--space-4);
    }
  }
</style>
