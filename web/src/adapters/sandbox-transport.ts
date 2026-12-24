import type { RealtimeHandlers, RealtimeSocket, RealtimeTransport } from '../application/ports';
import type { ClientMessage } from '../lib/protocol/ClientMessage';
import type { ViewRole } from '../lib/protocol/ViewRole';
import type { Scenario } from '../sandbox/scenarios';
import { viewFor } from '../sandbox/world';

const HEARTBEAT_MS = 25_000;

export class SandboxTransport implements RealtimeTransport {
  constructor(
    private readonly scenario: Scenario,
    private readonly role: ViewRole,
  ) {}

  open(handlers: RealtimeHandlers): RealtimeSocket {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (milliseconds: number, action: () => void) => timers.push(setTimeout(action, milliseconds));
    const play = () => {
      for (const step of this.scenario.steps) {
        later(step.afterMs, () => {
          handlers.onMessage({ type: 'snapshot', view: viewFor(step.world, this.role) });
          step.events?.forEach((event) => handlers.onMessage({ type: 'event', event }));
        });
      }
    };
    later(0, () => handlers.onOpen());
    const heartbeat = setInterval(() => handlers.onMessage({ type: 'heartbeat' }), HEARTBEAT_MS);
    return {
      send: (message: ClientMessage) => {
        if (message.type === 'hello') play();
        else if (message.type === 'command') later(50, () => handlers.onMessage({ type: 'accepted', requestId: message.requestId }));
      },
      close: () => {
        clearInterval(heartbeat);
        timers.forEach(clearTimeout);
      },
    };
  }
}
