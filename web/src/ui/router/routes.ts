import { isRole, type Role } from '../../domain/access';
import { normalizeCode } from '../../domain/codes';

export type Notice = 'lostAccess';

export type Route =
  | { readonly name: 'entry'; readonly notice: Notice | null }
  | {
      readonly name: 'join';
      readonly gameCode: string;
      readonly role: Role;
      readonly linkCode: string | null;
    }
  | { readonly name: 'role'; readonly role: Role; readonly gameCode: string };

const ROLE_PATHS: Record<Role, string> = { display: 'display', host: 'host', player: 'play' };

export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const params = new URLSearchParams(query);
  const [first, second] = path.split('/').filter((part) => part.length > 0);
  if (first === 'join' && second) {
    const as = params.get('as');
    return {
      name: 'join',
      gameCode: normalizeCode(second),
      role: isRole(as) ? as : 'player',
      linkCode: params.get('link') ? normalizeCode(params.get('link') ?? '') : null,
    };
  }
  const role = roleOfPath(first);
  if (role && second) {
    return { name: 'role', role, gameCode: normalizeCode(second) };
  }
  return { name: 'entry', notice: params.get('notice') === 'lostAccess' ? 'lostAccess' : null };
}

export function formatRoute(route: Route): string {
  switch (route.name) {
    case 'entry':
      return route.notice ? `#/?notice=${route.notice}` : '#/';
    case 'join': {
      const params = new URLSearchParams();
      if (route.role !== 'player') {
        params.set('as', route.role);
      }
      if (route.linkCode) {
        params.set('link', route.linkCode);
      }
      const query = params.toString();
      return `#/join/${route.gameCode}${query ? `?${query}` : ''}`;
    }
    case 'role':
      return `#/${ROLE_PATHS[route.role]}/${route.gameCode}`;
  }
}

function roleOfPath(path: string | undefined): Role | undefined {
  return (Object.keys(ROLE_PATHS) as Role[]).find((role) => ROLE_PATHS[role] === path);
}
