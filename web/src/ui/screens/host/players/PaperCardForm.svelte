<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import {
    columnOf,
    draftPaperCard,
    NUMBERS_PER_ROW,
    ROWS,
    type CardProblem,
    type Layout,
  } from '../../../../domain/paper-card';
  import { heldCardsOf } from '../../../../domain/host-selectors';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  interface Props {
    player: PlayerSummary;
    late: boolean;
    ondone: () => void;
  }

  let { player, late, ondone }: Props = $props();

  const context = host();
  const id = $props.id();
  const submission = new Submission();
  const inputs: HTMLInputElement[] = [];
  let texts = $state<string[]>(Array(ROWS * NUMBERS_PER_ROW).fill(''));
  let attempted = $state(false);
  let registeredNumbers = $state<string | null>(null);

  const rows = $derived(
    Array.from({ length: ROWS }, (_, row) =>
      texts.slice(row * NUMBERS_PER_ROW, (row + 1) * NUMBERS_PER_ROW).map((text) => (text.trim() === '' ? null : Number(text))),
    ),
  );
  const draft = $derived(draftPaperCard(rows));
  const visibleProblems = $derived(draft.problems.filter((problem) => attempted || problem.kind !== 'missing'));
  const invalidInputs = $derived(
    new Set(
      visibleProblems.flatMap((problem) =>
        'cell' in problem ? [problem.cell.row * NUMBERS_PER_ROW + problem.cell.entry] : [],
      ),
    ),
  );
  const problemColumns = $derived(
    new Set(visibleProblems.flatMap((problem) => ('column' in problem ? [problem.column] : []))),
  );
  const problemCells = $derived(
    new Set(
      visibleProblems.flatMap((problem) => {
        if (!('cell' in problem) || problem.kind === 'missing' || problem.kind === 'outOfRange') {
          return [];
        }
        const number = rows[problem.cell.row]?.[problem.cell.entry];
        return number == null ? [] : [`${problem.cell.row}-${columnOf(number)}`];
      }),
    ),
  );

  function describe(problem: CardProblem): string {
    switch (problem.kind) {
      case 'missing':
        return m.paper_problem_missing({ row: problem.cell.row + 1 });
      case 'outOfRange':
        return m.paper_problem_out_of_range({ row: problem.cell.row + 1, number: texts[index(problem)] ?? '' });
      case 'repeated':
        return m.paper_problem_repeated({ row: problem.cell.row + 1, number: texts[index(problem)] ?? '' });
      case 'sameColumn':
        return m.paper_problem_same_column({ row: problem.cell.row + 1, number: texts[index(problem)] ?? '' });
      case 'emptyColumn':
        return m.paper_problem_empty_column({ column: problem.column + 1 });
      case 'columnNotAscending':
        return m.paper_problem_not_ascending({ column: problem.column + 1 });
    }
  }

  function index(problem: Extract<CardProblem, { cell: unknown }>): number {
    return problem.cell.row * NUMBERS_PER_ROW + problem.cell.entry;
  }

  const uniqueMessages = $derived([...new Set(visibleProblems.filter((problem) => problem.kind !== 'missing').map(describe))]);
  const missingCount = $derived(attempted ? draft.problems.filter((problem) => problem.kind === 'missing').length : 0);

  function oninput(position: number, event: Event & { currentTarget: HTMLInputElement }) {
    const digits = event.currentTarget.value.replace(/\D/g, '').slice(0, 2);
    texts[position] = digits;
    event.currentTarget.value = digits;
    if (digits.length === 2) {
      inputs[position + 1]?.focus();
    }
  }

  function onkeydown(position: number, event: KeyboardEvent) {
    if (event.key === 'Enter' && position < inputs.length - 1) {
      event.preventDefault();
      inputs[position + 1]?.focus();
    }
  }

  function numbersKey(layout: Layout): string {
    return layout.flat().join(',');
  }

  const registered = $derived(
    registeredNumbers === null
      ? undefined
      : heldCardsOf(context.view, player.id).find((held) => numbersKey(held.card.layout) === registeredNumbers),
  );
  const outcome = $derived(
    registeredNumbers === null
      ? null
      : registered === undefined
        ? m.paper_card_registered()
        : registered.card.origin === 'pool'
          ? m.paper_card_from_pool({ card: registered.card.id })
          : m.paper_card_created({ card: registered.card.id }),
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    attempted = true;
    registeredNumbers = null;
    if (draft.problems.length > 0) {
      return;
    }
    const layout = draft.layout;
    submission.run(async () => {
      await context.commands.registerPaperCard(player.id, rows);
      registeredNumbers = numbersKey(layout);
      texts = Array(ROWS * NUMBERS_PER_ROW).fill('');
      attempted = false;
      inputs[0]?.focus();
    });
  }
</script>

<form class="form" onsubmit={submit} novalidate aria-labelledby="{id}-title">
  <h3 id="{id}-title">{late ? m.late_card_title() : m.register_paper_card_button()}</h3>
  <p class="hint">{late ? m.late_card_pool_hint() : m.paper_card_hint()}</p>
  {#each Array.from({ length: ROWS }, (_, row) => row) as row (row)}
    <fieldset class="row">
      <legend>{m.paper_card_row({ row: row + 1 })}</legend>
      {#each Array.from({ length: NUMBERS_PER_ROW }, (_, entry) => row * NUMBERS_PER_ROW + entry) as position (position)}
        <input
          bind:this={inputs[position]}
          value={texts[position]}
          inputmode="numeric"
          enterkeyhint={position === inputs.length - 1 ? 'done' : 'next'}
          autocomplete="off"
          maxlength="2"
          aria-label={m.paper_card_cell({ row: row + 1, entry: (position % NUMBERS_PER_ROW) + 1 })}
          aria-invalid={invalidInputs.has(position)}
          oninput={(event) => oninput(position, event)}
          onkeydown={(event) => onkeydown(position, event)}
        />
      {/each}
    </fieldset>
  {/each}

  <CardGrid
    layout={draft.layout}
    label={m.paper_card_preview()}
    {problemCells}
    {problemColumns}
  />

  {#if uniqueMessages.length > 0 || missingCount > 0}
    <ul class="problems" role="alert">
      {#if missingCount > 0}
        <li>{m.paper_problem_missing_count({ count: missingCount })}</li>
      {/if}
      {#each uniqueMessages as message (message)}
        <li>{message}</li>
      {/each}
    </ul>
  {/if}

  <ErrorMessage failure={submission.failure} />
  {#if outcome}
    <p class="outcome" role="status">
      {outcome}
      {#if late}
        {m.prize_pool({ amount: formatMoney(context.view.public.game.prizePoolCents, locale.current) })}
      {/if}
    </p>
  {/if}
  <div class="buttons">
    <Button type="submit" busy={submission.busy}>{m.register_card_button()}</Button>
    <Button variant="secondary" onclick={ondone}>{m.close_button()}</Button>
  </div>
</form>

<style>
  .form {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-m);
  }

  h3 {
    font-size: var(--text-m);
  }

  .row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-bottom: var(--space-1);
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  input {
    width: 100%;
    min-height: var(--touch-target);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
    font-size: var(--text-l);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  input[aria-invalid='true'] {
    border-color: var(--red-500);
  }

  .problems {
    margin: 0;
    padding-left: var(--space-5);
    color: var(--danger-text);
  }

  .outcome {
    color: var(--success);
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
