<script lang="ts">
  import { m } from '../../../../../paraglide/messages';
  import type { ReadingStage } from '../../../../../application/ports';
  import { guideQuad, type Quad } from '../../../../../domain/card-geometry';
  import { proposeRows, type ScanProposal } from '../../../../../domain/card-reading';
  import Button from '../../../../components/Button.svelte';
  import Dialog from '../../../../components/Dialog.svelte';
  import { services, type ScanPreset } from '../../../../services';
  import CameraView from './CameraView.svelte';
  import CornerAdjuster from './CornerAdjuster.svelte';

  interface Props {
    open: boolean;
    nickname: string;
    onread: (proposal: ScanProposal) => void;
    onclose?: () => void;
    preset?: ScanPreset;
  }

  let { open = $bindable(), nickname, onread, onclose, preset }: Props = $props();

  const { camera, recognizer, locator } = services();
  let liveCamera = $state(camera.available);
  let step = $state<'camera' | 'unreadable' | 'adjust' | 'reading' | 'failed'>('camera');
  let picture = $state.raw<ImageBitmap | null>(null);
  let corners = $state.raw<Quad | null>(null);
  let stage = $state<ReadingStage>('preparing');
  let capture = $state<(() => Promise<ImageBitmap>) | null>(null);
  let photoInput: HTMLInputElement | undefined = $state();
  let choosingPhoto = $state(false);
  let attempt = 0;

  $effect(() => {
    if (!open) {
      reset();
    }
  });

  $effect(() => {
    if (open && preset !== undefined && !preset.opened) {
      preset.opened = true;
      void applyPreset(preset);
    }
  });

  async function applyPreset(next: ScanPreset) {
    if (next.picture === undefined) {
      return;
    }
    adjust(await next.picture(), false);
    corners = next.corners ?? corners;
    if (next.read === true) {
      await read();
    }
  }

  function reset() {
    attempt += 1;
    picture?.close();
    picture = null;
    corners = null;
    step = 'camera';
  }

  function adjust(next: ImageBitmap, framed: boolean) {
    picture?.close();
    picture = next;
    const guide = guideQuad(next.width, next.height);
    corners = locator.locate(next, framed ? guide : null) ?? guide;
    step = 'adjust';
  }

  async function openPicture(load: () => Promise<ImageBitmap>, framed: boolean) {
    try {
      adjust(await load(), framed);
    } catch {
      step = 'unreadable';
    }
  }

  async function takePicture() {
    if (capture !== null) {
      await openPicture(capture, true);
    }
  }

  function choosePhoto() {
    choosingPhoto = true;
    photoInput?.click();
  }

  async function onphoto(event: Event & { currentTarget: HTMLInputElement }) {
    choosingPhoto = false;
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file !== undefined) {
      await openPicture(() => createImageBitmap(file, { imageOrientation: 'from-image' }), false);
    }
  }

  async function read() {
    if (picture === null || corners === null) {
      return;
    }
    const current = (attempt += 1);
    step = 'reading';
    stage = 'preparing';
    try {
      const readings = await recognizer.read(picture, corners, (next) => {
        if (current === attempt) {
          stage = next;
        }
      });
      if (current !== attempt) {
        return;
      }
      onread(proposeRows(readings));
      open = false;
    } catch {
      if (current === attempt) {
        step = 'failed';
      }
    }
  }

  function close() {
    open = false;
    onclose?.();
  }
</script>

<Dialog bind:open title={m.scanner_title({ nickname })} fullscreen>
  {#if open}
    <div class="scanner">
      {#if step === 'camera'}
        {#if liveCamera && !choosingPhoto}
          <CameraView {camera} bind:capture onunavailable={() => (liveCamera = false)} />
        {:else if !liveCamera}
          <p class="notice">{m.scanner_camera_unavailable()}</p>
        {/if}
      {:else if step === 'unreadable'}
        <p class="failure" role="alert">{m.scanner_photo_unreadable()}</p>
      {:else if step === 'adjust' && picture !== null && corners !== null}
        <CornerAdjuster {picture} bind:corners />
      {:else if step === 'reading'}
        <div class="progress" role="status" aria-live="polite">
          <span class="spinner" aria-hidden="true"></span>
          {stage === 'preparing' ? m.scanner_preparing() : m.scanner_reading()}
        </div>
      {:else if step === 'failed'}
        <p class="failure" role="alert">{m.scanner_failed()}</p>
      {/if}
    </div>
    <input bind:this={photoInput} class="photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif" onchange={onphoto} oncancel={() => (choosingPhoto = false)} tabindex="-1" />
  {/if}
  {#snippet actions()}
    {#if step === 'camera'}
      <Button variant="secondary" onclick={close}>{m.close_button()}</Button>
      <Button variant={liveCamera ? 'secondary' : 'primary'} icon="camera" onclick={choosePhoto}>{m.scanner_photo_button()}</Button>
      {#if liveCamera}
        <Button icon="camera" disabled={capture === null} onclick={takePicture}>{m.scanner_capture_button()}</Button>
      {/if}
    {:else if step === 'unreadable'}
      <Button variant="secondary" onclick={close}>{m.scanner_type_button()}</Button>
      <Button icon="camera" onclick={choosePhoto}>{m.scanner_photo_button()}</Button>
    {:else if step === 'adjust'}
      <Button variant="secondary" icon="back" onclick={() => (step = 'camera')}>{m.scanner_retake_button()}</Button>
      <Button icon="check" onclick={read}>{m.scanner_read_button()}</Button>
    {:else if step === 'reading'}
      <Button variant="secondary" onclick={close}>{m.close_button()}</Button>
    {:else}
      <Button variant="secondary" onclick={close}>{m.scanner_type_button()}</Button>
      <Button onclick={read}>{m.scanner_retry_button()}</Button>
    {/if}
  {/snippet}
</Dialog>

<style>
  .scanner {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-3);
    min-height: 0;
  }

  .notice {
    margin: 0;
    color: var(--warning);
  }

  .progress {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    min-height: 10rem;
    color: var(--text-strong);
  }

  .spinner {
    width: 1.5rem;
    height: 1.5rem;
    border: calc(3 * var(--px)) solid var(--tone-deep, rgb(255 255 255 / 20%));
    border-top-color: var(--neon-gold);
    border-radius: 50%;
    animation: spin 0.9s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 3s;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  .failure {
    margin: 0;
    color: var(--danger-text);
  }

  .photo {
    display: none;
  }
</style>
