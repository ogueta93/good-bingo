<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import type { ConnectionStatus } from '../../../application/session-connection';
  import ConnectionBadge from './ConnectionBadge.svelte';

  interface Props {
    code: string;
    status: ConnectionStatus;
    sticky?: boolean;
    compact?: boolean;
    children: Snippet;
  }

  let { code, status, sticky = false, compact = false, children }: Props = $props();
</script>

<header class={['bar', { sticky, compact }]}>
  <p class="code">
    <span class="visually-hidden">{m.shell_game_code({ code })}</span>
    <span aria-hidden="true"><span class="prefix">{m.shell_game_label()}</span> <span class="value">{code}</span></span>
  </p>
  <ConnectionBadge {status} {compact} />
  <div class="tools">
    {@render children()}
  </div>
</header>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    padding: var(--space-2) var(--space-4) calc(var(--space-2) + 2 * var(--px));
    background: var(--ink-800);
    box-shadow:
      inset 0 var(--px) 0 var(--ink-700),
      inset 0 calc(-2 * var(--px)) 0 var(--ink-900),
      inset 0 calc(-3 * var(--px)) 0 var(--ink-700);
  }

  .sticky {
    position: sticky;
    top: 0;
    z-index: 2;
  }

  .compact {
    flex-wrap: nowrap;
  }

  .code {
    color: var(--gold-500);
    font-family: var(--font-pixel);
    font-size: var(--text-l);
    font-weight: 700;
    letter-spacing: 0.08em;
    white-space: nowrap;
  }

  .value {
    font-family: var(--font-code);
    font-size: 1.25em;
    font-weight: 400;
  }

  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-left: auto;
    font-size: var(--text-s);
  }

  .tools :global(select) {
    padding-inline: var(--space-2);
  }

  .tools :global(.button) {
    padding-inline: var(--space-2);
    font-size: var(--text-s);
  }

  @media (max-width: 30rem) {
    .bar {
      padding-inline: var(--space-3);
    }

    .code {
      font-size: var(--text-m);
    }

    .prefix {
      display: none;
    }
  }
</style>
