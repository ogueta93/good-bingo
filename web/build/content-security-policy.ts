import type { Plugin } from 'vite';

export function contentSecurityPolicy(serverUrl: string): Plugin {
  const server = new URL(serverUrl);
  const socket = new URL(serverUrl);
  socket.protocol = server.protocol === 'https:' ? 'wss:' : 'ws:';
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "worker-src 'self'",
    `connect-src 'self' ${server.origin} ${socket.origin}`,
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
  return {
    name: 'good-bingo:content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  };
}
