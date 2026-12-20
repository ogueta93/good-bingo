<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { ConnectionStatus } from '../../../application/session-connection';
  import StatusBadge from '../../components/StatusBadge.svelte';

  interface Props {
    status: ConnectionStatus;
    compact?: boolean;
  }

  let { status, compact = false }: Props = $props();

  type Tone = 'ok' | 'warning' | 'error' | 'neutral';

  const badges: Record<ConnectionStatus['kind'], { tone: Tone; label: () => string }> = {
    connecting: { tone: 'neutral', label: () => m.status_connecting() },
    connected: { tone: 'ok', label: () => m.status_connected() },
    reconnecting: { tone: 'warning', label: () => m.status_reconnecting() },
    ended: { tone: 'error', label: () => m.status_ended() },
  };

  const LIGHTS: Record<Tone, string> = { ok: 'green', warning: 'gold', error: 'red', neutral: 'steel' };

  const badge = $derived(badges[status.kind]);
</script>

{#if compact}
  <span class={['light', `tone-${LIGHTS[badge.tone]}`, { blinking: badge.tone === 'warning' }]} role="status" title={badge.label()}>
    <span class="visually-hidden">{badge.label()}</span>
  </span>
{:else}
  <StatusBadge tone={badge.tone} label={badge.label()} />
{/if}

<style>
  .light {
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    background: var(--tone);
    box-shadow:
      0 0 0 var(--px) var(--ink-900),
      0 0 calc(3 * var(--px)) var(--tone);
  }

  .blinking {
    animation: blink 800ms steps(2, jump-none) infinite alternate;
  }

  @keyframes blink {
    to {
      opacity: 0.3;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .blinking {
      animation: none;
    }
  }
</style>
