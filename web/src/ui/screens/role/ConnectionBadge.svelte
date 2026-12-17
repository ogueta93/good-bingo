<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { ConnectionStatus } from '../../../application/session-connection';
  import StatusBadge from '../../components/StatusBadge.svelte';

  interface Props {
    status: ConnectionStatus;
  }

  let { status }: Props = $props();

  const badges: Record<ConnectionStatus['kind'], { tone: 'ok' | 'warning' | 'error' | 'neutral'; label: () => string }> = {
    connecting: { tone: 'neutral', label: () => m.status_connecting() },
    connected: { tone: 'ok', label: () => m.status_connected() },
    reconnecting: { tone: 'warning', label: () => m.status_reconnecting() },
    ended: { tone: 'error', label: () => m.status_ended() },
  };

  const badge = $derived(badges[status.kind]);
</script>

<StatusBadge tone={badge.tone} label={badge.label()} />
