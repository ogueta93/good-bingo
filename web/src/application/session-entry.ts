import type { CreateSessionRequest } from '../lib/protocol/CreateSessionRequest';
import type { JoinRequest } from '../lib/protocol/JoinRequest';
import { normalizeCode } from '../domain/codes';
import type { Role, StoredAccess } from '../domain/access';
import type { AccessStore, SessionApi, Timer } from './ports';

export type JoinDetails =
  | { readonly role: 'display'; readonly gameCode: string }
  | { readonly role: 'host'; readonly gameCode: string; readonly hostCode: string }
  | { readonly role: 'player'; readonly gameCode: string; readonly nickname: string }
  | { readonly role: 'player'; readonly gameCode: string; readonly linkCode: string };

export class SessionEntry {
  constructor(
    private readonly api: SessionApi,
    private readonly accesses: AccessStore,
    private readonly timer: Timer,
  ) {}

  async create(request: CreateSessionRequest): Promise<StoredAccess> {
    const created = await this.api.create(request);
    return this.remember(created.gameCode, 'host', created.token, null);
  }

  async join(details: JoinDetails): Promise<StoredAccess> {
    const gameCode = normalizeCode(details.gameCode);
    const joined = await this.api.join(joinRequest(gameCode, details));
    return this.remember(gameCode, joined.role, joined.token, joined.player);
  }

  stored(): StoredAccess[] {
    return this.accesses.all();
  }

  private remember(
    gameCode: string,
    role: Role,
    token: string,
    player: number | null,
  ): StoredAccess {
    const access: StoredAccess = {
      gameCode: normalizeCode(gameCode),
      role,
      token,
      player,
      savedAt: this.timer.now(),
    };
    this.accesses.save(access);
    return access;
  }
}

function joinRequest(code: string, details: JoinDetails): JoinRequest {
  const request: JoinRequest = {
    code,
    role: details.role,
    nickname: null,
    hostCode: null,
    linkCode: null,
  };
  if ('hostCode' in details) {
    return { ...request, hostCode: normalizeCode(details.hostCode) };
  }
  if ('linkCode' in details) {
    return { ...request, linkCode: normalizeCode(details.linkCode) };
  }
  if ('nickname' in details) {
    return { ...request, nickname: details.nickname.trim() };
  }
  return request;
}
