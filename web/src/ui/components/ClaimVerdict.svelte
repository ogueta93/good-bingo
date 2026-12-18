<script lang="ts">
  import { m } from '../../paraglide/messages';
  import StatusBadge from './StatusBadge.svelte';

  interface Props {
    correct: boolean;
  }

  let { correct }: Props = $props();
</script>

<StatusBadge tone={correct ? 'ok' : 'error'} label={correct ? m.claim_verdict_correct() : m.claim_verdict_incorrect()} />
