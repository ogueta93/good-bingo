<script lang="ts" module>
  export function tabId(base: string, tab: string): string {
    return `${base}-tab-${tab}`;
  }

  export function panelId(base: string, tab: string): string {
    return `${base}-panel-${tab}`;
  }
</script>

<script lang="ts" generics="T extends string">
  interface Tab {
    value: T;
    label: string;
    alert?: boolean;
  }

  interface Props {
    id: string;
    label: string;
    tabs: Tab[];
    value: T;
  }

  let { id, label, tabs, value = $bindable() }: Props = $props();

  let list: HTMLElement | undefined = $state();

  function select(next: T, focus: boolean) {
    value = next;
    if (focus) {
      list?.querySelector<HTMLButtonElement>(`#${CSS.escape(tabId(id, next))}`)?.focus();
    }
  }

  function onkeydown(event: KeyboardEvent) {
    const index = tabs.findIndex((tab) => tab.value === value);
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    const target = moves[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    const next = tabs[(target + tabs.length) % tabs.length];
    if (next) {
      select(next.value, true);
    }
  }
</script>

<div class="tabs" role="tablist" aria-label={label} bind:this={list} tabindex="-1" {onkeydown}>
  {#each tabs as tab (tab.value)}
    <button
      type="button"
      role="tab"
      id={tabId(id, tab.value)}
      aria-controls={panelId(id, tab.value)}
      aria-selected={tab.value === value}
      tabindex={tab.value === value ? 0 : -1}
      class={{ selected: tab.value === value }}
      onclick={() => select(tab.value, false)}
    >
      {tab.label}
      {#if tab.alert}
        <span class="alert" aria-hidden="true"></span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .tabs {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: var(--space-1);
    padding: var(--space-1);
    background: var(--surface-panel);
    outline: none;
  }

  button {
    position: relative;
    min-height: var(--touch-target);
    padding: var(--space-2);
    border: var(--border-width) solid transparent;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--text-normal);
    font: inherit;
    font-size: var(--text-s);
    font-weight: 700;
    cursor: pointer;
  }

  button.selected {
    border-color: var(--accent);
    color: var(--text-strong);
  }

  .alert {
    position: absolute;
    top: var(--space-1);
    right: var(--space-1);
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background: var(--red-500);
  }
</style>
