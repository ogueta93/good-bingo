<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { isDrumEmpty, TOTAL_BALLS } from '../../../../domain/host-controls';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Ball from '../../../components/Ball.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import NumberBoard from '../../../components/NumberBoard.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { phaseName } from '../figure-names';
  import { host } from '../host-context';
  import Arbitration from './Arbitration.svelte';
  import AutoDrawControls from './AutoDrawControls.svelte';
  import ProgressList from './ProgressList.svelte';
  import SettingsForm from './SettingsForm.svelte';

  const context = host();
  const view = $derived(context.view);
  const game = $derived(view.public.game);
  const last = $derived(game.drawn.at(-1));
  const playingCards = $derived(
    view.public.players.filter((player) => !player.resting).reduce((total, player) => total + player.cards, 0),
  );
  let confirmingClose = $state(false);
</script>

<Panel title={m.game_title({ number: game.number })}>
  <div class="status">
    <p class="phase">{view.public.closed ? m.session_closed() : phaseName(game.phase)}</p>
    {#if game.phase === 'cardSelection'}
      <p>{m.cards_in_play({ count: playingCards })}</p>
    {:else}
      <p>{m.prize_pool({ amount: formatMoney(game.prizePoolCents, locale.current) })}</p>
    {/if}
  </div>

  {#if game.phase === 'drawing' || game.phase === 'paused'}
    <div class="draw">
      {#if last !== undefined}
        <Ball number={last} size="xl" />
      {/if}
      <div class="draw-info">
        <p class="count">{m.balls_drawn({ count: game.drawn.length, total: TOTAL_BALLS })}</p>
        {#if isDrumEmpty(view)}
          <p class="notice">{m.drum_empty_notice()}</p>
        {/if}
        <div class="buttons">
          {#if context.can('drawBall')}
            <ActionButton icon="ball_blank" action={() => context.commands.drawBall()}>{m.draw_ball_button()}</ActionButton>
          {/if}
          {#if context.can('pause')}
            <ActionButton variant="secondary" action={() => context.commands.pause()}>{m.pause_button()}</ActionButton>
          {/if}
          {#if context.can('resume')}
            <ActionButton action={() => context.commands.resume()}>{m.resume_button()}</ActionButton>
          {/if}
        </div>
      </div>
    </div>
  {/if}

  {#if context.can('startDrawing')}
    <ActionButton icon="ticket" wide action={() => context.commands.startDrawing()}>{m.start_drawing_button()}</ActionButton>
  {/if}

  {#if game.phase === 'finished' && !view.public.closed}
    <p>{m.game_finished_text()}</p>
    <div class="buttons">
      <Button variant="secondary" onclick={() => context.showTab('results')}>{m.see_results_button()}</Button>
      {#if context.can('openNextGame')}
        <ActionButton action={() => context.commands.openNextGame()}>{m.next_game_button()}</ActionButton>
      {/if}
    </div>
  {/if}
</Panel>

{#if context.can('autoDraw')}
  <AutoDrawControls />
{/if}

{#if game.phase === 'paused'}
  <Arbitration />
{/if}

{#if context.can('registerLatePaperCard')}
  <Panel title={m.late_card_title()}>
    <p class="hint">{m.late_card_hint()}</p>
    <Button variant="secondary" onclick={() => context.showTab('players')}>{m.late_card_button()}</Button>
  </Panel>
{/if}

{#if game.phase === 'drawing' || game.phase === 'paused'}
  <ProgressList />
{/if}

{#if game.drawn.length > 0}
  <Panel title={m.board_title()}>
    <NumberBoard drawn={game.drawn} />
  </Panel>
{/if}

{#if context.can('changeSettings')}
  <SettingsForm />
{/if}

{#if context.can('closeSession')}
  <Panel title={m.close_session_title()}>
    <p class="hint">{m.close_session_hint()}</p>
    <Button variant="danger" onclick={() => (confirmingClose = true)}>{m.close_session_button()}</Button>
  </Panel>
  <ConfirmDialog
    bind:open={confirmingClose}
    title={m.close_session_confirm_title()}
    text={m.close_session_confirm_text()}
    confirmLabel={m.close_session_button()}
    onconfirm={() => context.commands.closeSession()}
  />
{/if}

<style>
  .status {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .phase {
    color: var(--accent);
    font-size: var(--text-l);
    font-weight: 700;
  }

  .draw {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
  }

  .draw-info {
    display: grid;
    flex: 1;
    gap: var(--space-3);
    min-width: 12rem;
  }

  .count {
    color: var(--text-strong);
    font-weight: 700;
  }

  .notice {
    color: var(--warning);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }
</style>
