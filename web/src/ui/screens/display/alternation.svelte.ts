/** Flips between two faces every `everyMs` while `active` holds, always starting from the first. */
export function alternation(active: () => boolean, everyMs: number): { readonly second: boolean } {
  let second = $state(false);

  $effect(() => {
    second = false;
    if (!active()) return;
    const timer = setInterval(() => (second = !second), everyMs);
    return () => clearInterval(timer);
  });

  return {
    get second() {
      return second;
    },
  };
}
