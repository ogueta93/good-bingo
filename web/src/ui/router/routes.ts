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

type Address = Pick<Location, 'pathname' | 'search' | 'hash'>;

const FORMER_PREFIX = '#/';

/** Whether the address uses the former format, with the whole route after a `#`. */
export function isFormerAddress({ hash }: Pick<Address, 'hash'>): boolean {
  return hash.startsWith(FORMER_PREFIX);
}

export function parseRoute(address: Address, base = import.meta.env.BASE_URL): Route {
  const { path, params, secrets } = partsOf(address, base);
  const [first, second] = path.split('/').filter((part) => part.length > 0);
  if (first === 'join' && second) {
    const as = params.get('as');
    const route: Route = {
      name: 'join',
      gameCode: normalizeCode(second),
      role: isRole(as) ? as : 'player',
      linkCode: secrets.get('link') ? normalizeCode(secrets.get('link') ?? '') : null,
    };
    const hostCode = secrets.get('host');
    return hostCode && route.role === 'host' ? { ...route, hostCode: normalizeCode(hostCode) } : route;
  }
  const role = roleOfPath(first);
  if (role && second) {
    const tab = params.get('tab');
    return tab ? { name: 'role', role, gameCode: normalizeCode(second), tab } : { name: 'role', role, gameCode: normalizeCode(second) };
  }
  return { name: 'entry', notice: params.get('notice') === 'lostAccess' ? 'lostAccess' : null };
}

function partsOf({ pathname, search, hash }: Address, base: string) {
  if (isFormerAddress({ hash })) {
    const [path = '', query = ''] = hash.slice(FORMER_PREFIX.length).split('?');
    const params = new URLSearchParams(query);
    return { path, params, secrets: params };
  }
  return {
    path: pathname.startsWith(base) ? pathname.slice(base.length) : '',
    params: new URLSearchParams(search),
    secrets: new URLSearchParams(hash.slice(1)),
  };
}

/** Link and host codes go after the `#`, the part of an address that browsers keep to themselves. */
export function formatRoute(route: Route, base = import.meta.env.BASE_URL): string {
  switch (route.name) {
    case 'entry':
      return route.notice ? `${base}?notice=${route.notice}` : base;
    case 'join': {
      const secrets = new URLSearchParams();
      if (route.linkCode) {
        secrets.set('link', route.linkCode);
      }
      if (route.hostCode) {
        secrets.set('host', route.hostCode);
      }
      const query = route.role === 'player' ? '' : `?as=${route.role}`;
      return `${base}join/${route.gameCode}${query}${secrets.size > 0 ? `#${secrets}` : ''}`;
    }
    case 'role':
      return `${base}${ROLE_PATHS[route.role]}/${route.gameCode}${route.tab ? `?tab=${encodeURIComponent(route.tab)}` : ''}`;
  }
}

function roleOfPath(path: string | undefined): Role | undefined {
  return (Object.keys(ROLE_PATHS) as Role[]).find((role) => ROLE_PATHS[role] === path);
}

export function siteLink(route: Route, location: Pick<Location, 'origin'> = window.location): string {
  return `${location.origin}${formatRoute(route)}`;
}
