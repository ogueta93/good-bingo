import { mount } from 'svelte';
import { PROTOCOL_VERSION } from './lib/protocol/protocolVersion';
import { SessionConnection } from './application/session-connection';
import { SessionEntry } from './application/session-entry';
import { HostCommands } from './application/host-commands';
import { PlayerCommands } from './application/player-commands';
import { DisplaySound } from './application/display-sound';
import { BrowserAudioPlayer } from './adapters/browser-audio-player';
import { BrowserCamera } from './adapters/browser-camera';
import { BundledSoundCatalog } from './adapters/bundled-sound-catalog';
import { BrowserNetworkSignals } from './adapters/browser-network-signals';
import { BrowserTimer } from './adapters/browser-timer';
import { BrowserWebSocketTransport } from './adapters/browser-websocket';
import { serverEndpoints } from './adapters/config';
import { GridLocator } from './adapters/grid-locator';
import { BrowserFullscreen } from './adapters/browser-fullscreen';
import { FetchSessionApi } from './adapters/fetch-session-api';
import { LocalStorageAccessStore } from './adapters/local-storage-access-store';
import { LocalStorageMixPreference } from './adapters/local-storage-mix-preference';
import { LocalStorageVoicePreference } from './adapters/local-storage-voice-preference';
import { TesseractCardRecognizer } from './adapters/tesseract-card-recognizer';
import { getLocale } from './paraglide/runtime';
import App from './ui/App.svelte';
import { servicesContext } from './ui/services';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/jersey-10/latin-400.css';
import './ui/styles/global.css';

const endpoints = serverEndpoints(import.meta.env.VITE_SERVER_URL);
const timer = new BrowserTimer();
const accesses = new LocalStorageAccessStore(window.localStorage);
const entry = new SessionEntry(new FetchSessionApi(endpoints.http), accesses, timer);
const transport = new BrowserWebSocketTransport(endpoints.socket);
const signals = new BrowserNetworkSignals(window, document);
const displaySound = new DisplaySound(
  new BrowserAudioPlayer(typeof Audio === 'undefined' ? undefined : () => new Audio(), navigator),
  new BundledSoundCatalog(),
  new LocalStorageVoicePreference(window.localStorage),
  new LocalStorageMixPreference(window.localStorage),
  timer,
);

document.documentElement.lang = getLocale();

const target = document.getElementById('app') as HTMLElement;
const context = servicesContext({
  entry,
  displaySound,
  fullscreen: new BrowserFullscreen(document),
  camera: new BrowserCamera(window.isSecureContext, navigator.mediaDevices),
  recognizer: new TesseractCardRecognizer(new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.origin).href),
  locator: new GridLocator(),
  connect: (access) =>
    new SessionConnection(access, {
      transport,
      accesses,
      signals,
      timer,
      protocolVersion: PROTOCOL_VERSION,
    }),
  hostCommands: (sender) => new HostCommands(sender),
  playerCommands: (sender, player) => new PlayerCommands(sender, player),
});
const params = new URLSearchParams(window.location.search);

if (import.meta.env.DEV && params.has('sandbox')) {
  void import('./sandbox/start').then(({ startSandbox }) => startSandbox(target, context, params, { timer, signals }));
} else {
  mount(App, { target, context });
}
