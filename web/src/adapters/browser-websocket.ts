import type { ServerMessage } from '../lib/protocol/ServerMessage';
import type { RealtimeHandlers, RealtimeSocket, RealtimeTransport } from '../application/ports';

export class BrowserWebSocketTransport implements RealtimeTransport {
  constructor(private readonly url: string) {}

  open(handlers: RealtimeHandlers): RealtimeSocket {
    const socket = new WebSocket(this.url);
    let closed = false;
    const closeOnce = () => {
      if (!closed) {
        closed = true;
        handlers.onClose();
      }
    };
    socket.addEventListener('open', () => handlers.onOpen());
    socket.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (typeof event.data === 'string') {
        const message = parse(event.data);
        if (message !== null) {
          handlers.onMessage(message);
        }
      }
    });
    socket.addEventListener('close', closeOnce);
    socket.addEventListener('error', () => socket.close());
    return {
      send: (message) => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify(message));
        }
      },
      close: () => {
        closed = true;
        socket.close();
      },
    };
  }
}

function parse(data: string): ServerMessage | null {
  try {
    return JSON.parse(data) as ServerMessage;
  } catch {
    return null;
  }
}
