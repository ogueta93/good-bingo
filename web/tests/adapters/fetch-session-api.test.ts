import { describe, expect, it } from 'vitest';
import { FetchSessionApi } from '../../src/adapters/fetch-session-api';
import { failureOf } from '../../src/application/failure';

const JOIN = { code: 'ABC123', role: 'display', nickname: null, hostCode: null, linkCode: null } as const;

function apiAnswering(response: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const api = new FetchSessionApi('https://bingo.example.com', async (input, init) => {
    calls.push({ url: String(input), init });
    return response();
  });
  return { api, calls };
}

describe('FetchSessionApi', () => {
  it('posts JSON to the session endpoints', async () => {
    const { api, calls } = apiAnswering(() => Response.json({ role: 'display', token: 't', player: null }));
    await expect(api.join(JOIN)).resolves.toEqual({ role: 'display', token: 't', player: null });
    expect(calls[0]?.url).toBe('https://bingo.example.com/api/sessions/join');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual(JOIN);

    await api.create({ priceCents: 100, linePercentage: 20, bingoPercentage: 70, series: 10, currency: 'eur', rounding: true }).catch(() => {});
    expect(calls[1]?.url).toBe('https://bingo.example.com/api/sessions');
  });

  it('reports the error code the server answers with', async () => {
    const { api } = apiAnswering(() => Response.json({ code: 'nickname_taken' }, { status: 409 }));
    await expect(api.join(JOIN).catch(failureOf)).resolves.toEqual({ kind: 'server', code: 'nickname_taken' });
  });

  it('reports an internal error when the error body is unreadable', async () => {
    const { api } = apiAnswering(() => new Response('<html>', { status: 502 }));
    await expect(api.join(JOIN).catch(failureOf)).resolves.toEqual({ kind: 'server', code: 'internal_error' });
  });

  it('reports a connection failure when the server cannot be reached', async () => {
    const { api } = apiAnswering(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.join(JOIN).catch(failureOf)).resolves.toEqual({ kind: 'connection' });
  });
});
