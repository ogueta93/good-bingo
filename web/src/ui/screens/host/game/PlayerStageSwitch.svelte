<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import Button from '../../../components/Button.svelte';
  import Toast from '../../../components/Toast.svelte';
  import { failureMessage } from '../../../i18n/errors';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  const context = host();
  const visible = $derived(context.view.public.playerStageVisible);
  const submission = new Submission();
  let notice = $state<string | null>(null);

  async function toggle() {
    const next = !visible;
    await submission.run(() => context.commands.setPlayerStage(next));
    if (submission.failure) {
      notice = failureMessage(submission.failure);
    } else {
      notice = next ? m.player_stage_shown() : m.player_stage_hidden();
    }
  }
</script>

<Button
  size="small"
  variant={visible ? 'info' : 'secondary'}
  icon={visible ? 'phone' : 'phoneOff'}
  iconOnly
  class="player-stage-switch"
  title={m.player_stage_switch()}
  aria-pressed={visible}
  busy={submission.busy}
  onclick={toggle}
>
  {m.player_stage_switch()}
</Button>
<Toast bind:message={notice} />
