<script lang="ts">
  import { encode } from 'uqr';

  interface Props {
    value: string;
    label: string;
  }

  let { value, label }: Props = $props();

  const qr = $derived(encode(value, { ecc: 'M', border: 2 }));
  const path = $derived(
    qr.data
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
      .join(''),
  );
</script>

<svg class="qr" viewBox="0 0 {qr.size} {qr.size}" role="img" aria-label={label} shape-rendering="crispEdges">
  <rect width={qr.size} height={qr.size} class="paper" />
  <path d={path} class="ink" />
</svg>

<style>
  .qr {
    display: block;
    width: var(--qr-size, min(16rem, 100%));
    height: auto;
    border-radius: var(--radius-s);
    box-shadow:
      0 0 0 var(--px) var(--neon-cyan),
      0 0 calc(6 * var(--px)) var(--neon-cyan);
  }

  .paper {
    fill: #f4f1ff;
  }

  .ink {
    fill: var(--ink-900);
  }
</style>
