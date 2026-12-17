const DEFAULT_SERVER_URL = 'http://localhost:8080';

export interface ServerEndpoints {
  readonly http: string;
  readonly socket: string;
}

export function serverEndpoints(configured: string | undefined): ServerEndpoints {
  const base = new URL(configured?.trim() || DEFAULT_SERVER_URL);
  const http = base.href.replace(/\/+$/, '');
  const socket = new URL(`${http}/api/ws`);
  socket.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
  return { http, socket: socket.href };
}
