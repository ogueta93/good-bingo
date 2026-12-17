import type { CreateSessionRequest } from '../lib/protocol/CreateSessionRequest';
import type { CreateSessionResponse } from '../lib/protocol/CreateSessionResponse';
import type { ErrorBody } from '../lib/protocol/ErrorBody';
import type { JoinRequest } from '../lib/protocol/JoinRequest';
import type { JoinResponse } from '../lib/protocol/JoinResponse';
import { connectionFailure, serverFailure } from '../application/failure';
import type { SessionApi } from '../application/ports';

export class FetchSessionApi implements SessionApi {
  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  create(request: CreateSessionRequest): Promise<CreateSessionResponse> {
    return this.post('/api/sessions', request);
  }

  join(request: JoinRequest): Promise<JoinResponse> {
    return this.post('/api/sessions/join', request);
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    let response: Response;
    try {
      response = await this.fetcher(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw connectionFailure();
    }
    if (!response.ok) {
      throw serverFailure((await errorBody(response))?.code ?? 'internal_error');
    }
    return (await response.json()) as T;
  }
}

async function errorBody(response: Response): Promise<ErrorBody | null> {
  try {
    return (await response.json()) as ErrorBody;
  } catch {
    return null;
  }
}
