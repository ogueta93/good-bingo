<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { isDrumEmpty } from '../../../../domain/host-controls';
  import { paidPlayers, pendingClaims } from '../../../../domain/host-selectors';
  import { extraPotCents, figurePrizeCents, prizePoolCents } from '../../../../domain/prize-pool';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import LastBallRoll from '../../shared/LastBallRoll.svelte';
  import { stageView } from '../../../game-views.svelte';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import Panel from '../../../components/Panel.svelte';
  import StatStrip, { type Stat } from '../../../components/StatStrip.svelte';
  import { phaseName } from '../../shared/figure-names';
  import GameStage from '../../shared/GameStage.svelte';
  import StageViewToggle from '../../shared/StageViewToggle.svelte';
  import { host } from '../host-context';
  import AutoDrawControls from './AutoDrawControls.svelte';
  import PlayerStageSwitch from './PlayerStageSwitch.svelte';
  import PaymentList from './PaymentList.svelte';
  import SettingsForm from './SettingsForm.svelte';

  const context = host();
  const view = $derived(context.view);
  const game = $derived(view.public.game);
  const playingCards = $derived(
    view.public.players.filter((player) => !player.resting).reduce((total, player) => total + player.cards, 0),
  );
  const money = (cents: number) => formatMoney(cents, locale.current);
  const stats = $derived<Stat[]>([
    { label: m.hud_cards(), value: playingCards, icon: 'ticket', tone: 'cyan' },
    { label: m.hud_pool(), value: money(prizePoolCents(view)), icon: 'bag', tone: 'green', badge: extraPotCents(view) > 0 ? m.extra_pot_badge({ amount: money(extraPotCents(view)) }) : null },
    { label: m.hud_line_prize(), value: money(figurePrizeCents(view, 'line')), icon: 'line', tone: 'violet' },
    { label: m.hud_bingo_prize(), value: money(figurePrizeCents(view, 'bingo')), icon: 'winner', tone: 'gold' },
  ]);
  let confirmingClose = $state(false);
  let confirmingGala = $state(false);
  let confirmingAbort = $state(false);
  let configuring = $state(false);
  const anyPaid = $derived(paidPlayers(view).length > 0);
  let drawing = $state(false);
  const id = $props.id();
  const playing = $derived(game.phase !== 'cardSelection' && !view.public.closed);
</script>

<div class="game-box">
<Panel title={playing ? phaseName(game.phase) : m.game_title({ number: game.number })} tone="green">
  {#snippet aside()}
    {#if playing}
      <div class="stage-controls">
        {#if stageView.current === 'standings'}
          <LastBallRoll drawn={game.drawn} />
        {/if}
        <StageViewToggle withStandings />
        <span class="divider" aria-hidden="true"></span>
        <PlayerStageSwitch />
        {#if context.can('abortGame')}
          <Button
            size="small"
            variant="danger"
            icon="cross"
            iconOnly
            class="abort"
            title={m.abort_game_button()}
            onclick={() => (confirmingAbort = true)}
          >
            {m.abort_game_button()}
          </Button>
        {/if}
      </div>
    {:else}
      <span class="phase">{view.public.closed ? m.session_closed() : phaseName(game.phase)}</span>
      {#if context.can('setPlayerStage')}
        <PlayerStageSwitch />
      {/if}
    {/if}
  {/snippet}
  {#if game.phase === 'cardSelection'}
    <div class="selection">
      <StatStrip {stats} columns={stats.length} />
      {#if context.can('setPaid') && view.public.players.length > 0}
        <PaymentList />
      {/if}
    </div>
  {/if}

  {#if playing}
    <div class="play">
      <div class="stage">
        <GameStage drawn={game.drawn} busy={drawing} standingsOf={view} />
      </div>
      {#if game.phase === 'drawing' || game.phase === 'paused'}
        <section class="controls" aria-labelledby="{id}-controls">
          <h3 id="{id}-controls" class="controls-title">{m.game_controls_title()}</h3>
          {#if isDrumEmpty(view)}
            <p class="notice">{m.drum_empty_notice()}</p>
          {:else if pendingClaims(view).length > 0}
            <p class="notice">{m.claims_block_draw_notice()}</p>
          {/if}
          <div class="buttons">
            {#if context.can('drawBall')}
              <ActionButton icon="ball" bind:busy={drawing} action={() => context.commands.drawBall()}>{m.draw_ball_button()}</ActionButton>
            {/if}
            {#if context.can('pause')}
              <ActionButton variant="secondary" icon="pause" class="pause" title={m.pause_button()} action={() => context.commands.pause()}>
                {m.pause_button()}
              </ActionButton>
            {/if}
            {#if context.can('resume')}
              <ActionButton action={() => context.commands.resume()}>{m.resume_button()}</ActionButton>
            {/if}
          </div>
          {#if context.can('autoDraw')}
            <AutoDrawControls />
          {/if}
        </section>
      {:else if game.phase === 'finished'}
        <section class="controls" aria-labelledby="{id}-controls">
          <h3 id="{id}-controls" class="controls-title">{m.game_controls_title()}</h3>
          <p>{m.game_finished_text()}</p>
          <div class="buttons">
            <Button variant="secondary" onclick={() => context.showTab('results')}>{m.see_results_button()}</Button>
            {#if context.can('openNextGame')}
              <ActionButton action={() => context.commands.openNextGame()}>{m.next_game_button()}</ActionButton>
            {/if}
          </div>
        </section>
      {/if}
    </div>
  {/if}

  {#if context.can('startDrawing') || context.can('changeSettings')}
    <div class="start-bar">
    {#if context.can('startDrawing') && !anyPaid}
      <p class="hint">{m.start_needs_payment()}</p>
    {/if}
    <div class="start">
      {#if context.can('startDrawing')}
        <ActionButton icon="ball" wide disabled={!anyPaid} action={() => context.commands.startDrawing()}>{m.start_drawing_button()}</ActionButton>
      {/if}
      {#if context.can('changeSettings')}
        <Button variant="info" icon="settings" class="settings" onclick={() => (configuring = true)}>{m.settings_button()}</Button>
      {/if}
    </div>
    </div>
  {/if}
</Panel>
</div>

{#if context.can('changeSettings')}
  <SettingsForm bind:open={configuring} />
{/if}

<ConfirmDialog
  bind:open={confirmingAbort}
  title={m.abort_game_confirm_title({ number: game.number })}
  text={m.abort_game_confirm_text()}
  confirmLabel={m.abort_game_button()}
  onconfirm={() => context.commands.abortGame()}
/>

{#if context.can('closeSession')}
  <Panel title={m.close_session_title()} tone="red">
    {#if context.can('closeSessionWithGala')}
      <p class="hint">{m.close_with_gala_hint()}</p>
      <Button variant="claim" icon="winner" onclick={() => (confirmingGala = true)}>{m.close_with_gala_button()}</Button>
    {/if}
    <p class="hint">{m.close_session_hint()}</p>
    <Button variant="danger" onclick={() => (confirmingClose = true)}>{m.close_session_button()}</Button>
  </Panel>
  <ConfirmDialog
    bind:open={confirmingGala}
    title={m.close_with_gala_confirm_title()}
    text={m.close_with_gala_confirm_text()}
    confirmLabel={m.close_with_gala_confirm_button()}
    confirmVariant="claim"
    onconfirm={() => context.commands.closeSessionWithGala()}
  />
  <ConfirmDialog
    bind:open={confirmingClose}
    title={m.close_session_confirm_title()}
    text={m.close_session_confirm_text()}
    confirmLabel={m.close_session_button()}
    onconfirm={() => context.commands.closeSession()}
  />
{/if}

<style>
  .phase {
    color: var(--accent);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    text-transform: uppercase;
  }

  .game-box {
    min-width: 0;
  }

  .game-box :global(.band.with-aside) {
    flex-wrap: wrap;
    row-gap: var(--space-1);
  }

  .stage-controls {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .selection {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--space-4);
  }

  .selection > :global(.stat-strip) {
    flex: 1 1 100%;
  }

  .selection > :global(.payments) {
    flex: 1 1 18rem;
  }

  .start-bar {
    position: sticky;
    bottom: var(--sticky-bottom, 0px);
    z-index: 1;
    display: grid;
    gap: var(--space-2);
    margin: 0 calc(-1 * var(--space-4)) calc(-1 * var(--space-4));
    padding: var(--space-3) var(--space-4);
    border-top: var(--px) solid var(--neon-violet-deep);
    background: rgb(21 16 48);
    box-shadow: 0 calc(-3 * var(--px)) calc(6 * var(--px)) rgb(10 7 22 / 70%);
  }

  .start {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
  }

  .start > :global(*:first-child) {
    flex: 1 1 8rem;
  }

  .play {
    display: grid;
    gap: var(--space-4);
  }

  .stage {
    --stage-height: clamp(10rem, 30dvh, 20rem);
  }

  .controls {
    display: grid;
    gap: var(--space-3);
    padding-top: var(--space-3);
    border-top: var(--px) solid var(--neon-violet-deep);
  }

  .controls-title {
    margin: 0;
    color: var(--neon-cyan);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-transform: uppercase;
  }

  @media (min-width: 48rem) {
    .play {
      grid-template-columns: minmax(0, 1fr) 18rem;
      align-items: start;
    }

    .stage {
      --stage-height: clamp(16rem, 55dvh, 34rem);
    }

    .controls {
      align-self: center;
      padding-top: 0;
      padding-left: var(--space-4);
      border-top: 0;
      border-left: var(--px) solid var(--neon-violet-deep);
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .play {
      grid-template-columns: minmax(0, 1fr) 17rem;
      gap: var(--space-3);
      align-items: center;
    }

    .stage {
      --stage-height: clamp(6rem, calc(100dvh - var(--session-bar-height) - 6.25rem), 15rem);
    }

    .controls {
      gap: var(--space-1);
      padding-top: 0;
      padding-left: var(--space-3);
      border-top: 0;
      border-left: var(--px) solid var(--neon-violet-deep);
    }

    .controls-title {
      display: none;
    }

    .buttons {
      flex-wrap: nowrap;
    }

    .buttons :global(.button) {
      min-height: 2.25rem;
      padding-block: var(--space-1);
    }

    .buttons :global(.pause .button) {
      min-width: 2.5rem;
      padding-inline: var(--space-2);
    }

    .buttons :global(.pause .label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .start-bar {
      position: static;
    }
  }

  .notice {
    color: var(--warning);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .divider {
    align-self: stretch;
    width: var(--px);
    margin-inline: var(--space-1);
    background: var(--neon-violet-deep);
  }

  .stage-controls :global(:is(.abort, .player-stage-switch)) {
    min-width: 2rem;
    min-height: 2rem;
    padding: var(--space-1);
  }

  @media (max-width: 23rem) {
    .game-box :global(.band.with-aside) {
      justify-content: center;
      padding-inline: var(--space-2);
    }

    .stage-controls {
      gap: var(--space-1);
    }

    .stage-controls .divider {
      display: none;
    }
  }

  .hint {
    color: var(--text-muted);
  }
</style>
