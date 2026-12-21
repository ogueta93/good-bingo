<script lang="ts" module>
  export function tabId(base: string, tab: string): string {
    return `${base}-tab-${tab}`;
  }

  export function panelId(base: string, tab: string): string {
    return `${base}-panel-${tab}`;
  }
</script>

<script lang="ts" generics="T extends string">
  import NeonFrame from './NeonFrame.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import type { IconName } from './pixel-icons';

  interface Tab {
    value: T;
    label: string;
    icon?: IconName;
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
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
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
    <NeonFrame
      as="button"
      tone={tab.value === value ? 'cyan' : 'steel'}
      fill={tab.value === value ? 'face' : 'dark'}
      glow={tab.value === value}
      class={['tab', { selected: tab.value === value }]}
      type="button"
      role="tab"
      id={tabId(id, tab.value)}
      aria-controls={panelId(id, tab.value)}
      aria-selected={tab.value === value}
      tabindex={tab.value === value ? 0 : -1}
      onclick={() => select(tab.value, false)}
    >
      {#if tab.icon}
        <PixelIcon name={tab.icon} class="tab-icon" />
      {/if}
      <span class="tab-label">{tab.label}</span>
      {#if tab.alert}
        <span class="alert" aria-hidden="true"></span>
      {/if}
    </NeonFrame>
  {/each}
</div>

<style>
  .tabs {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-1) var(--space-1);
    border-top: var(--px) solid var(--neon-violet-deep);
    background: rgb(10 7 22 / 94%);
    outline: none;
  }

  .tabs :global(.tab) {
    font-family: var(--font-pixel);
    font-weight: 700;
    min-height: var(--touch-target);
    min-width: 0;
    padding: var(--space-2) var(--px);
    font-size: min(var(--text-s), 3.4vw);
    line-height: 1.2;
    cursor: pointer;
  }

  .tab-label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tabs :global(.tab:has(.tab-icon)) {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: var(--px);
    padding-block: var(--space-1);
  }

  .tabs :global(.tab:not(.selected)) {
    color: var(--text-normal);
    text-shadow: none;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .tabs {
      grid-auto-columns: auto;
      grid-auto-rows: minmax(2.75rem, 4.5rem);
      grid-auto-flow: row;
      align-content: center;
      gap: var(--space-2);
      height: 100%;
      padding: var(--space-2);
      border-top: 0;
      border-right: var(--px) solid var(--neon-violet-deep);
    }

    .tabs :global(.tab) {
      min-height: 0;
      padding-inline: 0;
      font-size: 0.6875rem;
      letter-spacing: 0;
    }
  }

  .alert {
    position: absolute;
    top: calc(2 * var(--px));
    right: calc(2 * var(--px));
    width: calc(3 * var(--px));
    height: calc(3 * var(--px));
    background: var(--red-500);
    box-shadow: 0 0 0 var(--px) var(--ink-900);
  }
</style>
