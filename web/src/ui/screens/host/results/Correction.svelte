<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { Figure } from '../../../../lib/protocol/Figure';
  import type { SettlementView } from '../../../../lib/protocol/SettlementView';
  import { isFigureComplete } from '../../../../domain/figures';
  import { cardsInGame } from '../../../../domain/host-selectors';
  import Button from '../../../components/Button.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import Panel from '../../../components/Panel.svelte';
  import { Submission } from '../../../submission.svelte';
  import { figureName } from '../../shared/figure-names';
  import { host } from '../host-context';
  import { nicknameOf } from '../../../../domain/nickname';

  interface Props {
    settlement: SettlementView;
  }

  let { settlement }: Props = $props();

  const FIGURES: readonly Figure[] = ['line', 'bingo'];

  const context = host();
  const submission = new Submission();
  const cards = $derived(cardsInGame(context.view));
  const winnersOf = (figure: Figure) =>
    untrack(() => settlement.payouts.filter((payout) => payout.figure === figure).map((payout) => payout.card));
  let chosen = $state<Record<Figure, number[]>>({ line: winnersOf('line'), bingo: winnersOf('bingo') });
  let open = $state(false);
  let done = $state(false);

  function toggle(figure: Figure, card: number, checked: boolean) {
    const current = chosen[figure];
    chosen[figure] = checked ? [...current, card] : current.filter((id) => id !== card);
  }

  function submit() {
    done = false;
    submission.run(async () => {
      await context.commands.correctWinners(chosen.line, chosen.bingo);
      done = true;
      open = false;
    });
  }
</script>

<Panel title={m.correction_title()}>
  <p class="hint">{m.correction_hint()}</p>
  {#if done}
    <p class="done" role="status">{m.correction_done()}</p>
  {/if}
  {#if open}
    {#each FIGURES as figure (figure)}
      <fieldset>
        <legend>{m.correction_winners({ figure: figureName(figure) })}</legend>
        {#each cards as held (held.card.id)}
          {@const complete = isFigureComplete(figure, held.card.layout, context.view.public.game.drawn)}
          <label class={['choice', { disabled: !complete }]}>
            <input
              type="checkbox"
              disabled={!complete}
              checked={chosen[figure].includes(held.card.id)}
              onchange={(event) => toggle(figure, held.card.id, event.currentTarget.checked)}
            />
            <span>
              {m.card_label({ card: held.card.id, nickname: nicknameOf(context.view, held.player) })}
              {#if !complete}<small>{m.figure_incomplete()}</small>{/if}
            </span>
          </label>
        {/each}
      </fieldset>
    {/each}
    <ErrorMessage failure={submission.failure} />
    {#if chosen.bingo.length === 0}
      <p class="error">{m.correction_needs_bingo()}</p>
    {/if}
    <div class="buttons">
      <Button busy={submission.busy} disabled={chosen.bingo.length === 0} onclick={submit}>{m.correction_save_button()}</Button>
      <Button variant="secondary" onclick={() => (open = false)}>{m.cancel_button()}</Button>
    </div>
  {:else}
    <Button variant="secondary" onclick={() => (open = true)}>{m.correction_open_button()}</Button>
  {/if}
</Panel>

<style>
  fieldset {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: var(--space-3);
    border: var(--border-width) solid var(--border-subtle);
    border-radius: var(--radius-m);
  }

  legend {
    padding: 0 var(--space-2);
    color: var(--text-strong);
    font-weight: 700;
  }

  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--touch-target);
    cursor: pointer;
  }

  .choice.disabled {
    color: var(--text-muted);
    cursor: not-allowed;
  }

  small {
    margin-left: var(--space-2);
  }

  input {
    width: 1.5rem;
    height: 1.5rem;
    accent-color: var(--accent);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }

  .done {
    color: var(--success);
  }

  .error {
    color: var(--danger-text);
  }
</style>
