<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { Submission } from '../submission.svelte';
  import Button from './Button.svelte';
  import Dialog from './Dialog.svelte';
  import ErrorMessage from './ErrorMessage.svelte';

  interface Props {
    open: boolean;
    title: string;
    text: string;
    confirmLabel: string;
    onconfirm: () => Promise<void>;
  }

  let { open = $bindable(), title, text, confirmLabel, onconfirm }: Props = $props();

  const submission = new Submission();

  function confirm() {
    submission.run(async () => {
      await onconfirm();
      open = false;
    });
  }
</script>

<Dialog bind:open {title}>
  <p>{text}</p>
  <ErrorMessage failure={submission.failure} />
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (open = false)}>{m.cancel_button()}</Button>
    <Button variant="danger" busy={submission.busy} onclick={confirm}>{confirmLabel}</Button>
  {/snippet}
</Dialog>
