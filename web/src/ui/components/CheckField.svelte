<script lang="ts">
  interface Props {
    id: string;
    label: string;
    hint?: string;
    checked: boolean;
  }

  let { id, label, hint, checked = $bindable() }: Props = $props();
</script>

<div class="check-field">
  <label class="choice" for={id}>
    <input {id} type="checkbox" bind:checked aria-describedby={hint ? `${id}-hint` : undefined} />
    <span>{label}</span>
  </label>
  {#if hint}<p class="hint" id="{id}-hint">{hint}</p>{/if}
</div>

<style>
  .check-field {
    display: grid;
    gap: var(--space-1);
  }

  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--touch-target);
    color: var(--text-strong);
    font-weight: 700;
    cursor: pointer;
  }

  input {
    width: 1.5rem;
    height: 1.5rem;
    flex: none;
    accent-color: var(--accent);
  }

  .hint {
    color: var(--text-muted);
    font-size: var(--text-s);
  }
</style>
