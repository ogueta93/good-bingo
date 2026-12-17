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
  import Panel from '../../../components/Panel.svelte';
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

  function apply(event: SubmitEvent) {
    event.preventDefault();
    attempted = true;
    if (isValidAutoDrawInterval(interval)) {
      submission.run(() => context.commands.setAutoDraw(interval));
    }
  }
</script>

<Panel title={m.auto_draw_title()}>
  {#if autoDraw.intervalSeconds !== null}
    <div class="running">
      <p>{m.auto_draw_on({ seconds: autoDraw.intervalSeconds })}</p>
      {#if autoDraw.nextDrawAt !== null}
        <Countdown intervalSeconds={autoDraw.intervalSeconds} nextDrawAt={autoDraw.nextDrawAt} />
      {:else}
        <p class="hint">{m.auto_draw_waiting()}</p>
      {/if}
    </div>
  {/if}
  <form class="form" onsubmit={apply} novalidate>
    <NumberField
      id="{id}-interval"
      label={m.field_auto_draw_interval()}
      bind:value={interval}
      min={MIN_AUTO_DRAW_SECONDS}
      max={MAX_AUTO_DRAW_SECONDS}
      error={invalid ? m.invalid_interval_hint({ min: MIN_AUTO_DRAW_SECONDS, max: MAX_AUTO_DRAW_SECONDS }) : undefined}
    />
    <ErrorMessage failure={submission.failure} />
    <div class="buttons">
      <Button type="submit" busy={submission.busy}>
        {autoDraw.intervalSeconds === null ? m.auto_draw_start_button() : m.auto_draw_change_button()}
      </Button>
      {#if autoDraw.intervalSeconds !== null}
        <Button variant="secondary" busy={submission.busy} onclick={() => submission.run(() => context.commands.setAutoDraw(null))}>
          {m.auto_draw_stop_button()}
        </Button>
      {/if}
    </div>
  </form>
</Panel>

<style>
  .running {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    color: var(--text-strong);
    font-weight: 700;
  }

  .form {
    display: grid;
    gap: var(--space-3);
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
