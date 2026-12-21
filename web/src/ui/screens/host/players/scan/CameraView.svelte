<script lang="ts">
  import { m } from '../../../../../paraglide/messages';
  import type { Camera } from '../../../../../application/ports';
  import { gridSegments, guideQuad } from '../../../../../domain/card-geometry';

  interface Props {
    camera: Camera;
    onunavailable: () => void;
    capture?: (() => Promise<ImageBitmap>) | null;
  }

  let { camera, onunavailable, capture = $bindable(null) }: Props = $props();

  let video: HTMLVideoElement | undefined = $state();
  let size = $state<{ width: number; height: number } | null>(null);
  let visible = $state(!document.hidden);

  const guide = $derived(size === null ? null : guideQuad(size.width, size.height));
  const segments = $derived(guide === null ? [] : gridSegments(guide));

  $effect(() => {
    const onchange = () => (visible = !document.hidden);
    document.addEventListener('visibilitychange', onchange);
    return () => document.removeEventListener('visibilitychange', onchange);
  });

  $effect(() => {
    if (!visible || video === undefined) {
      return;
    }
    const element = video;
    let stream: MediaStream | null = null;
    let stopped = false;
    camera
      .open()
      .then(async (opened) => {
        if (stopped) {
          stopTracks(opened);
          return;
        }
        stream = opened;
        element.srcObject = opened;
        await element.play();
      })
      .catch(() => {
        if (!stopped) {
          onunavailable();
        }
      });
    return () => {
      stopped = true;
      capture = null;
      size = null;
      element.srcObject = null;
      if (stream !== null) {
        stopTracks(stream);
      }
    };
  });

  function stopTracks(stream: MediaStream) {
    stream.getTracks().forEach((track) => track.stop());
  }

  $effect(() => {
    const orientation = matchMedia('(orientation: portrait)');
    const remeasure = () => requestAnimationFrame(measure);
    orientation.addEventListener('change', remeasure);
    return () => orientation.removeEventListener('change', remeasure);
  });

  /** The stream turns with the phone: its frame size changes without new metadata. */
  function measure() {
    if (video === undefined || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }
    const element = video;
    if (size?.width !== element.videoWidth || size?.height !== element.videoHeight) {
      size = { width: element.videoWidth, height: element.videoHeight };
    }
    capture ??= () => createImageBitmap(element);
  }
</script>

<div class="stage">
  <div class="frame" style:--ratio={size === null ? 4 / 3 : size.width / size.height}>
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} onloadedmetadata={measure} onresize={measure} autoplay muted playsinline></video>
    {#if size !== null && guide !== null}
      <svg viewBox="0 0 {size.width} {size.height}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <path
          class="shade"
          fill-rule="evenodd"
          d="M0 0H{size.width}V{size.height}H0Z M{guide.map((corner) => `${corner.x} ${corner.y}`).join('L')}Z"
        />
        {#each segments as segment, index (index)}
          <line x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y} />
        {/each}
      </svg>
    {/if}
  </div>
</div>
<p class="hint">{m.scanner_frame_hint()}{#if size !== null && size.height > size.width}{' '}{m.scanner_rotate_hint()}{/if}</p>

<style>
  .stage {
    display: grid;
    flex: 1;
    place-items: center;
    min-height: 0;
    container-type: size;
  }

  .frame {
    display: grid;
    width: min(100cqw, calc(100cqh * var(--ratio)));
    aspect-ratio: var(--ratio);
    margin-inline: auto;
    background: rgb(5 3 16);
    border-radius: var(--radius-s);
    overflow: hidden;
  }

  video,
  svg {
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
  }

  video {
    object-fit: contain;
  }

  .shade {
    fill: rgb(5 3 16 / 55%);
  }

  line {
    stroke: var(--neon-gold);
    stroke-width: 2px;
    vector-effect: non-scaling-stroke;
  }

  .hint {
    margin: 0;
    color: var(--text-muted);
  }
</style>
