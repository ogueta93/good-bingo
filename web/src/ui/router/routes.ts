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
      readonly hostCode?: string;
    }
  | { readonly name: 'role'; readonly role: Role; readonly gameCode: string; readonly tab?: string };

const ROLE_PATHS: Record<Role, string> = { display: 'display', host: 'host', player: 'play' };

export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?');
  const params = new URLSearchParams(query);
  const [first, second] = path.split('/').filter((part) => part.length > 0);
  if (first === 'join' && second) {
    const as = params.get('as');
    const route: Route = {
      name: 'join',
      gameCode: normalizeCode(second),
      role: isRole(as) ? as : 'player',
      linkCode: params.get('link') ? normalizeCode(params.get('link') ?? '') : null,
    };
    const hostCode = params.get('host');
    return hostCode && route.role === 'host' ? { ...route, hostCode: normalizeCode(hostCode) } : route;
  }
  const role = roleOfPath(first);
  if (role && second) {
    const tab = params.get('tab');
    return tab ? { name: 'role', role, gameCode: normalizeCode(second), tab } : { name: 'role', role, gameCode: normalizeCode(second) };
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
      if (route.hostCode) {
        params.set('host', route.hostCode);
      }
      const query = params.toString();
      return `#/join/${route.gameCode}${query ? `?${query}` : ''}`;
    }
    case 'role':
      return `#/${ROLE_PATHS[route.role]}/${route.gameCode}${route.tab ? `?tab=${encodeURIComponent(route.tab)}` : ''}`;
  }
}

function roleOfPath(path: string | undefined): Role | undefined {
  return (Object.keys(ROLE_PATHS) as Role[]).find((role) => ROLE_PATHS[role] === path);
}

export function carriesSecret(route: Route): boolean {
  return route.name === 'join' && (route.linkCode !== null || route.hostCode !== undefined);
}

export function siteLink(route: Route, location: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  return `${location.origin}${location.pathname}${formatRoute(route)}`;
}
