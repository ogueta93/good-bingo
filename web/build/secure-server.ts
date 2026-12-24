const SAME_MACHINE = /^(localhost|127(\.\d+){3}|\[::1\])$/;

export function requireSecureServer(serverUrl: string, allowInsecure: boolean): void {
  const { protocol, hostname } = new URL(serverUrl);
  if (protocol === 'https:' || SAME_MACHINE.test(hostname) || allowInsecure) return;
  throw new Error(
    `VITE_SERVER_URL (${serverUrl}) is not encrypted. Use https://, or set VITE_ALLOW_INSECURE_HTTP=true on a private network.`,
  );
}
