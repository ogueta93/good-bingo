<script lang="ts">
  import { m } from '../../paraglide/messages';
  import type { ClaimView } from '../../lib/protocol/ClaimView';
  import StatusBadge from './StatusBadge.svelte';

  interface Props {
    correct: ClaimView['correct'];
  }

  let { correct }: Props = $props();
</script>

{#if correct !== null}
  <StatusBadge tone={correct ? 'ok' : 'error'} label={correct ? m.claim_verdict_correct() : m.claim_verdict_incorrect()} />
{/if}
