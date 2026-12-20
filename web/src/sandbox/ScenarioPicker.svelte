<script lang="ts" module>
  export interface ScenarioGroup {
    readonly title: string;
    readonly names: readonly string[];
  }
</script>

<script lang="ts">
  import type { ViewRole } from '../lib/protocol/ViewRole';

  interface Props {
    groups: readonly ScenarioGroup[];
    scenario: string;
    roles: readonly ViewRole[];
    role: ViewRole;
  }

  let { groups, scenario, roles, role }: Props = $props();

  let hidden = $state(false);
  let filter = $state('');

  const visible = $derived.by(() => {
    const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
    return groups
      .map((group) => ({
        title: group.title,
        names: matches(group.title) ? group.names : group.names.filter((name) => name === scenario || matches(name)),
      }))
      .filter((group) => group.names.length > 0);
  });

  function open(next: { scenario?: string; role?: ViewRole }) {
    const params = new URLSearchParams(window.location.search);
    params.set('sandbox', next.scenario ?? scenario);
    params.set('role', next.role ?? role);
    window.location.search = params.toString();
  }

  function toggle(event: KeyboardEvent) {
    if (event.key === 'h' && !event.ctrlKey && !event.metaKey && !(event.target instanceof HTMLSelectElement) && !(event.target instanceof HTMLInputElement)) {
      hidden = !hidden;
    }
  }
</script>

<svelte:window onkeydown={toggle} />

{#if !hidden}
  <aside class="picker" aria-label="Sandbox">
    <input type="search" bind:value={filter} placeholder="filter: bingo rejected…" aria-label="Filter scenarios" />
    <select value={scenario} onchange={(event) => open({ scenario: event.currentTarget.value })} aria-label="Scenario">
      {#each visible as group (group.title)}
        <optgroup label={group.title}>
          {#each group.names as name (name)}
            <option value={name}>{name}</option>
          {/each}
        </optgroup>
      {/each}
    </select>
    <select value={role} onchange={(event) => open({ role: event.currentTarget.value as ViewRole })} aria-label="Role">
      {#each roles as name (name)}
        <option value={name}>{name}</option>
      {/each}
    </select>
    <button type="button" onclick={() => window.location.reload()} title="R">↻</button>
    <span class="keys">R replay · H hide</span>
  </aside>
{/if}

<style>
  .picker {
    position: fixed;
    bottom: 0.5rem;
    left: 0.5rem;
    z-index: 10000;
    display: flex;
    gap: 0.4rem;
    align-items: center;
    padding: 0.35rem 0.5rem;
    border: 1px solid rgb(255 255 255 / 25%);
    border-radius: 0.4rem;
    background: rgb(0 0 0 / 75%);
    color: #fff;
    font: 0.8rem/1.2 system-ui, sans-serif;
    opacity: 0.35;
    transition: opacity 0.15s;
  }

  .picker:hover,
  .picker:focus-within {
    opacity: 1;
  }

  input,
  select,
  button {
    padding: 0.15rem 0.3rem;
    border: 1px solid rgb(255 255 255 / 30%);
    border-radius: 0.25rem;
    background: #111;
    color: inherit;
    font: inherit;
  }

  input {
    width: 11rem;
  }

  .keys {
    color: rgb(255 255 255 / 60%);
  }
</style>
