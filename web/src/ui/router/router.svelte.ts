import { formatRoute, parseRoute, type Route } from './routes';

let current = $state<Route>(parseRoute(window.location.hash));

window.addEventListener('hashchange', () => {
  current = parseRoute(window.location.hash);
});

export const router = {
  get current(): Route {
    return current;
  },
  go(route: Route): void {
    window.location.hash = formatRoute(route);
  },
  replace(route: Route): void {
    window.history.replaceState(null, '', formatRoute(route));
    current = route;
  },
};
