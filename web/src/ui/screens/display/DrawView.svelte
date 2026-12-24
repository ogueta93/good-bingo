<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { TOTAL_BALLS } from '../../../domain/host-controls';
  import Countdown from '../../components/Countdown.svelte';
  import HudCounter from '../../components/HudCounter.svelte';
  import NumberBoard from '../../components/NumberBoard.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import DrawStage from '../shared/DrawStage.svelte';
  import { revealedBalls } from '../shared/revealed-balls.svelte';
  import { services } from '../../services';
  import BallRack from './BallRack.svelte';
  import { drawSounds } from './draw-sounds.svelte';
  import { sceneSounds } from './scene-sounds.svelte';
  import SpecialNumberScene from './SpecialNumberScene.svelte';
  import { specialScene } from './special-scene.svelte';
  import LiveStandings from '../shared/LiveStandings.svelte';
  import PrizeCounters from '../shared/PrizeCounters.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const RACK_SLOTS = 6;

  const game = $derived(view.public.game);
  const autoDraw = $derived(view.public.autoDraw);
  const revealed = revealedBalls(() => game.drawn);
  drawSounds(() => game.drawn.length, services().displaySound);
  const scene = specialScene(() => game.drawn, () => locale.current);
  sceneSounds(() => scene.current, services().displaySound);
  const recent = $derived(game.drawn.slice(0, -1).slice(-RACK_SLOTS).reverse());
</script>

<div class="draw">
  <div class="board">
    <NumberBoard drawn={revealed.current} />
    <SpecialNumberScene playing={scene.current} />
  </div>
  <div class="stage">
    <BallRack balls={recent} slots={RACK_SLOTS} />
    <DrawStage drawn={game.drawn} featured mirrored />
    <div class="counters">
      <HudCounter icon="ball" label={m.hud_balls()} value={`${game.drawn.length}/${TOTAL_BALLS}`} />
      <HudCounter icon="bag" tone="green" label={m.hud_pool()} value={formatMoney(game.prizePoolCents, locale.current)} />
      <PrizeCounters {view} />
    </div>
    {#if game.phase !== 'paused' && autoDraw.intervalSeconds !== null && autoDraw.nextDrawAt !== null}
      <p class="countdown">
        <Countdown intervalSeconds={autoDraw.intervalSeconds} nextDrawAt={autoDraw.nextDrawAt} drawnCount={game.drawn.length} />
      </p>
    {/if}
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
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .board {
    position: relative;
    grid-area: board;
    min-width: 0;
  }

  .stage {
    display: grid;
    grid-area: stage;
    align-content: start;
    gap: clamp(var(--space-2), 1.5dvh, var(--space-4));
    min-width: 0;
    min-height: 0;
  }

  .standings {
    grid-area: standings;
    min-width: 0;
  }

  .counters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
    width: 100%;
    container-type: inline-size;
  }

  .counters :global(.hud-counter .value) {
    --dot: clamp(1px, round(down, 1cqi - 1.2px, 1px), var(--art-px));
  }

  .counters > :global(.hud-counter) {
    min-width: 0;
  }

  .counters :global(.hud-counter .screen) {
    gap: var(--space-1);
    padding-inline: var(--space-2);
  }

  .countdown {
    font-size: var(--text-l);
  }

  @media (min-width: 64rem) and (orientation: landscape) {
    .draw {
      grid-template-areas: 'standings board stage';
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: minmax(12rem, min(22rem, 29vw)) auto minmax(0, 1fr);
      align-items: start;
    }

    .board {
      width: min(
        calc((100dvh - 8rem) * 1.05),
        calc(100vw - 40rem),
        calc(100vw - min(23rem, 31vw) - 120 * var(--art-px))
      );
    }

    .standings {
      align-self: stretch;
      min-height: 0;
    }
  }
</style>
