import { describe, expect, it } from 'vitest';
import transcripts from '../fixtures/session-transcript.json';
import type { ServerMessage } from '../../src/lib/protocol/ServerMessage';
import type { SessionView } from '../../src/lib/protocol/SessionView';
import {
  applyEvent,
  applyProbabilities,
  fromSnapshot,
  type SessionState,
} from '../../src/domain/session-state';

interface Transcript {
  label: string;
  messages: ServerMessage[];
  finalView: SessionView;
}

function replay(messages: ServerMessage[]): SessionState | null {
  let state: SessionState | null = null;
  for (const message of messages) {
    if (message.type === 'snapshot') {
      state = fromSnapshot(message.view);
    } else if (state && message.type === 'event') {
      state = applyEvent(state, message.event);
    } else if (state && message.type === 'probabilities') {
      state = applyProbabilities(state, message);
    }
  }
  return state;
}

const EVENTS_FOLLOWED_BY_RESYNC = new Set<string>(['nextGameOpened', 'playerLeft']);

function isProjectable(messages: ServerMessage[], snapshotIndex: number): boolean {
  const previous = messages[snapshotIndex - 1];
  return previous?.type !== 'event' || !EVENTS_FOLLOWED_BY_RESYNC.has(previous.event.type);
}

function viewBefore(messages: ServerMessage[], snapshotIndex: number): SessionView {
  const snapshot = messages[snapshotIndex];
  if (snapshot?.type !== 'snapshot') {
    throw new Error('not a snapshot');
  }
  return snapshot.view;
}

describe.each(transcripts as unknown as Transcript[])('$label transcript', ({ messages, finalView }) => {
  it('ends with the view the server gives the role', () => {
    expect(replay(messages)?.view).toEqual(finalView);
  });

  it('reaches every later snapshot from events alone, except resyncs after a reset', () => {
    messages.forEach((message, index) => {
      if (index > 0 && message.type === 'snapshot' && isProjectable(messages, index)) {
        const projected = replay(messages.slice(0, index));
        expect(projected?.view, `snapshot ${index}`).toEqual(viewBefore(messages, index));
      }
    });
  });
});
