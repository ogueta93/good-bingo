<script lang="ts">
  type Tone = 'ok' | 'warning' | 'error' | 'neutral';

  interface Props {
    tone: Tone;
    label: string;
  }

  let { tone, label }: Props = $props();
</script>

<span class={['badge', tone]} role="status">
  <span class="dot" aria-hidden="true"></span>
  {label}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3);
    border-radius: 999px;
    background: var(--surface-page);
    color: var(--text-strong);
    font-size: var(--text-s);
    font-weight: 600;
  }

  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: var(--text-muted);
  }

  .ok .dot {
    background: var(--success);
  }

  .warning .dot {
    background: var(--warning);
  }

  .error .dot {
    background: var(--danger-text);
  }
</style>
