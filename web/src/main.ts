import { mount } from 'svelte';
import { PROTOCOL_VERSION } from './lib/protocol/protocolVersion';
import { SessionConnection } from './application/session-connection';
import { SessionEntry } from './application/session-entry';
import { HostCommands } from './application/host-commands';
import { PlayerCommands } from './application/player-commands';
import { BrowserNetworkSignals } from './adapters/browser-network-signals';
import { BrowserTimer } from './adapters/browser-timer';
import { BrowserWebSocketTransport } from './adapters/browser-websocket';
import { serverEndpoints } from './adapters/config';
import { FetchSessionApi } from './adapters/fetch-session-api';
import { LocalStorageAccessStore } from './adapters/local-storage-access-store';
import { getLocale } from './paraglide/runtime';
import App from './ui/App.svelte';
import { servicesContext } from './ui/services';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import './ui/styles/global.css';

const endpoints = serverEndpoints(import.meta.env.VITE_SERVER_URL);
const timer = new BrowserTimer();
const accesses = new LocalStorageAccessStore(window.localStorage);
const entry = new SessionEntry(new FetchSessionApi(endpoints.http), accesses, timer);
const transport = new BrowserWebSocketTransport(endpoints.socket);
const signals = new BrowserNetworkSignals(window, document);

document.documentElement.lang = getLocale();

mount(App, {
  target: document.getElementById('app') as HTMLElement,
  context: servicesContext({
    entry,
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
  }),
});
