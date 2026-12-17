<script lang="ts">
  interface Props {
    label: string;
    percent: number;
  }

  let { label, percent }: Props = $props();
  const id = $props.id();
</script>

<div class="meter">
  <span id={id} class="label">{label}</span>
  <progress aria-labelledby={id} max="100" value={percent}>{percent}%</progress>
</div>

<style>
  .meter {
    display: grid;
    grid-template-columns: 4rem 1fr;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-s);
  }

  .label {
    color: var(--text-muted);
  }

  progress {
    width: 100%;
    height: 0.625rem;
    accent-color: var(--accent);
  }
</style>
