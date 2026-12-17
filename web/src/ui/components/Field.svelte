<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    id: string;
    label: string;
    hint?: string | undefined;
    error?: string | undefined;
    control: Snippet<[{ describedBy: string | undefined; invalid: boolean }]>;
  }

  let { id, label, hint, error, control }: Props = $props();

  const hintId = $derived(`${id}-hint`);
  const errorId = $derived(`${id}-error`);
  const describedBy = $derived(
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined,
  );
</script>

<div class="field">
  <label for={id}>{label}</label>
  {@render control({ describedBy, invalid: Boolean(error) })}
  {#if hint}
    <p class="hint" id={hintId}>{hint}</p>
  {/if}
  {#if error}
    <p class="error" id={errorId}>{error}</p>
  {/if}
</div>

<style>
  .field {
    display: grid;
    gap: var(--space-1);
  }

  label {
    color: var(--text-strong);
    font-weight: 600;
  }

  .hint {
    color: var(--text-muted);
    font-size: var(--text-s);
  }

  .error {
    color: var(--danger-text);
    font-size: var(--text-s);
  }

  .field :global(input) {
    width: 100%;
    min-height: var(--touch-target);
    padding: var(--space-2) var(--space-3);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
  }

  .field :global(input[aria-invalid='true']) {
    border-color: var(--danger-text);
  }
</style>
