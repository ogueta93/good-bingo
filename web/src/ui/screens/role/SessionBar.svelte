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

  .tools :global(select:not(dialog *)) {
    padding-inline: var(--space-2);
  }

  .tools :global(.button:not(dialog *)) {
    padding-inline: var(--space-2);
    font-size: var(--text-s);
  }

  @media (max-width: 30rem), (orientation: landscape) and (max-height: 32rem) {
    .tools :global(.button:has(.button-icon):not(dialog *)) {
      padding-inline: var(--space-2);
    }

    .tools :global(.button:has(.button-icon):not(dialog *) .label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .bar {
      position: sticky;
      top: 0;
      z-index: 2;
      flex-wrap: nowrap;
      height: var(--session-bar-height);
      padding-block: 0 calc(2 * var(--px));
    }

    .code {
      font-size: var(--text-m);
    }

    .prefix {
      display: none;
    }

    .tools :global(.button:not(dialog *)) {
      height: 2rem;
      min-height: 0;
      min-width: 2.25rem;
      margin-block: 0;
      padding-block: 0;
    }

    .tools :global(select:not(dialog *)) {
      height: 2rem;
      min-height: 0;
      padding-block: 0;
    }
  }

  @media (max-width: 30rem) {
    .bar {
      gap: var(--space-1) var(--space-2);
      padding-inline: var(--space-2);
    }

    .tools {
      gap: var(--space-1);
    }

    .tools :global(.button:not(dialog *)) {
      min-width: 2.5rem;
      margin-inline: 0;
    }

    .tools :global(select:not(dialog *)) {
      padding-inline: var(--space-1);
    }

    .code {
      font-size: var(--text-m);
    }

    .prefix {
      display: none;
    }
  }
</style>
