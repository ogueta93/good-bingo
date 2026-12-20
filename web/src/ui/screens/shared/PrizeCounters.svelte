<script lang="ts">
  import { figurePrizeCents, isLineClaimed } from '../../../domain/prize-pool';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import { m } from '../../../paraglide/messages';
  import HudCounter from '../../components/HudCounter.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';

  interface Props {
    view: SessionView;
  }

  let { view }: Props = $props();

  const lineClaimed = $derived(isLineClaimed(view));
</script>

<HudCounter icon="line" tone="violet" label={m.hud_line_prize()} spent={lineClaimed ? m.hud_line_claimed() : undefined} value={formatMoney(figurePrizeCents(view, 'line'), locale.current)} />
<HudCounter icon="winner" tone="gold" label={m.hud_bingo_prize()} value={formatMoney(figurePrizeCents(view, 'bingo'), locale.current)} />
