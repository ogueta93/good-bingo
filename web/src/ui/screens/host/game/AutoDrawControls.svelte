<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import {
    isValidAutoDrawInterval,
    MAX_AUTO_DRAW_SECONDS,
    MIN_AUTO_DRAW_SECONDS,
  } from '../../../../domain/host-inputs';
  import Button from '../../../components/Button.svelte';
  import Countdown from '../../../components/Countdown.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  const DEFAULT_INTERVAL = 8;

  const context = host();
  const id = $props.id();
  const autoDraw = $derived(context.view.public.autoDraw);
  let interval = $state(untrack(() => context.view.public.autoDraw.intervalSeconds) ?? DEFAULT_INTERVAL);
  let attempted = $state(false);
  const submission = new Submission();
  const invalid = $derived(attempted && !isValidAutoDrawInterval(interval));
  const running = $derived(autoDraw.intervalSeconds !== null);

  function apply(event: SubmitEvent) {
    event.preventDefault();
    attempted = true;
    if (isValidAutoDrawInterval(interval)) {
      submission.run(() => context.commands.setAutoDraw(interval));
    }
  }
</script>

<section class="auto" aria-labelledby="{id}-title">
  <div class="status">
    <h3 id="{id}-title" class="title">{m.auto_draw_title()}</h3>
    {#if autoDraw.intervalSeconds !== null}
      {#if autoDraw.nextDrawAt !== null}
        <Countdown intervalSeconds={autoDraw.intervalSeconds} nextDrawAt={autoDraw.nextDrawAt} drawnCount={context.view.public.game.drawn.length} />
      {:else}
        <span class="hint">{m.auto_draw_waiting()}</span>
      {/if}
    {:else}
      <span class="hint">{m.auto_draw_off()}</span>
    {/if}
  </div>
  <form class="form" onsubmit={apply} novalidate>
    <NumberField
      id="{id}-interval"
      label={m.field_auto_draw_interval()}
      bind:value={interval}
      min={MIN_AUTO_DRAW_SECONDS}
      max={MAX_AUTO_DRAW_SECONDS}
      inline
      error={invalid ? m.invalid_interval_hint({ min: MIN_AUTO_DRAW_SECONDS, max: MAX_AUTO_DRAW_SECONDS }) : undefined}
    />
    <div class="buttons">
      <Button type="submit" size="small" busy={submission.busy}>
        {running ? m.auto_draw_change_button() : m.auto_draw_start_button()}
      </Button>
      {#if running}
        <Button variant="secondary" size="small" busy={submission.busy} onclick={() => submission.run(() => context.commands.setAutoDraw(null))}>
          {m.auto_draw_stop_button()}
        </Button>
      {/if}
    </div>
  </form>
  <ErrorMessage failure={submission.failure} />
</section>

<style>
  .auto {
    display: grid;
    gap: var(--space-2);
  }

  .status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 2rem;
  }

  .title {
    margin: 0;
    color: var(--neon-cyan);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-transform: uppercase;
  }

  .form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }

  .buttons {
    display: flex;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
    font-size: var(--text-s);
  }
</style>
