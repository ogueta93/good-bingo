<script lang="ts">
  import type { Failure } from '../../application/failure';
  import { failureMessage } from '../i18n/errors';

  interface Props {
    failure?: Failure | null;
    message?: string | null;
  }

  let { failure = null, message = null }: Props = $props();

  const text = $derived(failure ? failureMessage(failure) : message);
</script>

<div class="slot" role="alert">
  {#if text}
    <p class="error">{text}</p>
  {/if}
</div>

<style>
  .error {
    padding: var(--space-3) var(--space-4);
    border-left: 4px solid var(--danger-text);
    border-radius: var(--radius-s);
    background: rgb(162 38 51 / 25%);
    color: var(--text-strong);
  }
</style>
