import { formatRoute, isFormerAddress, parseRoute, type Route } from './routes';

let current = $state<Route>(readAddress());

window.addEventListener('popstate', () => {
  current = readAddress();
});

function readAddress(): Route {
  const route = parseRoute(window.location);
  if (isFormerAddress(window.location)) {
    window.history.replaceState(null, '', formatRoute(route));
  }
  return route;
}

export const router = {
  get current(): Route {
    return current;
  },
  go(route: Route): void {
    window.history.pushState(null, '', formatRoute(route));
    current = route;
  },
  replace(route: Route): void {
    window.history.replaceState(null, '', formatRoute(route));
    current = route;
  },
};
