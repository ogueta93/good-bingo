<script lang="ts">
  import KitFrame, { type Tone as FrameTone } from './KitFrame.svelte';

  type Tone = 'ok' | 'warning' | 'error' | 'neutral';

  interface Props {
    tone: Tone;
    label: string;
  }

  let { tone, label }: Props = $props();

  const FRAME_TONES: Record<Tone, FrameTone> = {
    ok: 'green',
    warning: 'orange',
    error: 'red',
    neutral: 'gray',
  };
</script>

<KitFrame as="span" tone={FRAME_TONES[tone]} hollow class="badge" role="status">{label}</KitFrame>

<style>
  :global(.badge) {
    display: inline-flex;
    align-items: center;
    color: var(--plate-light);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    font-weight: 700;
    line-height: 1.2;
  }

  :global(.badge.frame-css) {
    padding: var(--px) calc(3 * var(--px)) calc(2 * var(--px));
  }
</style>
