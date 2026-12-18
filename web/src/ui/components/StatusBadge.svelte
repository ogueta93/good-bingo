<script lang="ts">
  import NeonFrame, { type NeonTone } from './NeonFrame.svelte';

  type Tone = 'ok' | 'warning' | 'error' | 'neutral';

  interface Props {
    tone: Tone;
    label: string;
  }

  let { tone, label }: Props = $props();

  const TONES: Record<Tone, NeonTone> = {
    ok: 'green',
    warning: 'gold',
    error: 'red',
    neutral: 'steel',
  };
</script>

<NeonFrame as="span" tone={TONES[tone]} fill="dark" class="badge" role="status">{label}</NeonFrame>

<style>
  :global(.badge) {
    display: inline-flex;
    align-items: center;
    padding: var(--px) calc(3 * var(--px));
    color: var(--tone);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    line-height: 1.2;
    text-shadow: 0 0 calc(2 * var(--px)) var(--tone-glow);
  }
</style>
