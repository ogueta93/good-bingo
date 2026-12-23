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
  import type { ScanProposal } from '../../../../domain/card-reading';
  import Button from '../../../components/Button.svelte';
  import CardGrid from '../../../components/CardGrid.svelte';
  import Dialog from '../../../components/Dialog.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';
  import { services } from '../../../services';
  import { untrack } from 'svelte';
  import CardScanner from './scan/CardScanner.svelte';

  interface Props {
    player: PlayerSummary;
    open: boolean;
  }

  let { player, open = $bindable() }: Props = $props();

  const context = host();
  const id = $props.id();
  const submission = new Submission();
  const inputs: HTMLInputElement[] = [];
  let texts = $state<string[]>(Array(ROWS * NUMBERS_PER_ROW).fill(''));
  let attempted = $state(false);
  let registeredNumbers = $state<string | null>(null);
  const scanPreset = services().scanPreset;
  let scanning = $state(scanPreset?.opened === false && scanPreset.player === untrack(() => player.id));
  let toCheck = $state<ReadonlySet<number>>(new Set());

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

  function fill(proposal: ScanProposal) {
    texts = proposal.rows.flat().map((number) => (number === null ? '' : String(number)));
    toCheck = new Set([...proposal.doubtful, ...texts.flatMap((text, position) => (text === '' ? [position] : []))]);
    attempted = false;
    registeredNumbers = null;
  }

  function checked(position: number) {
    if (toCheck.has(position)) {
      toCheck = new Set([...toCheck].filter((other) => other !== position));
    }
  }

  function oninput(position: number, event: Event & { currentTarget: HTMLInputElement }) {
    checked(position);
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
      toCheck = new Set();
      attempted = false;
      inputs[0]?.focus();
    });
  }
</script>

<Dialog bind:open title={m.register_paper_card_title({ nickname: player.nickname })} sheet wide>
<form id="{id}-form" class="form" onsubmit={submit} novalidate aria-label={m.register_paper_card_button()}>
  <div class="intro">
    <p class="hint">{m.paper_card_hint()}</p>
    <Button variant="info" size="small" icon="camera" onclick={() => (scanning = true)}>{m.scan_card_button()}</Button>
  </div>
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
          class:check={toCheck.has(position) && !invalidInputs.has(position)}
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

  {#if toCheck.size > 0}
    <p class="to-check" role="status">{m.paper_scan_to_check({ count: toCheck.size })}</p>
  {/if}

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

  {#if outcome}
    <p class="outcome" role="status">
      {outcome}
    </p>
  {/if}
</form>
  {#snippet actions()}
    <ErrorMessage failure={submission.failure} />
    <Button variant="secondary" onclick={() => (open = false)}>{m.close_button()}</Button>
    <Button type="submit" form="{id}-form" icon="scratch" busy={submission.busy}>{m.register_card_button()}</Button>
  {/snippet}
</Dialog>

<CardScanner bind:open={scanning} nickname={player.nickname} onread={fill} preset={scanning ? scanPreset : undefined} />

<style>
  .form {
    display: grid;
    gap: var(--space-3);
  }

  .intro {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-3);
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .form {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--space-2) var(--space-4);
      align-items: start;
    }

    .form > :global(*) {
      grid-column: 1 / -1;
    }

    .form > .row {
      grid-column: 1;
    }

    .form > :global(.card-frame) {
      grid-column: 2;
      grid-row: 2 / span 3;
      align-self: center;
    }

    input {
      min-height: 2.5rem;
    }
  }

  .hint {
    flex: 1 1 14rem;
    margin: 0;
    color: var(--text-muted);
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

  input.check {
    border-color: var(--warning);
    box-shadow: 0 0 0 var(--px) var(--warning);
  }

  .to-check {
    margin: 0;
    color: var(--warning);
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


  .hint {
    color: var(--text-muted);
  }
</style>
