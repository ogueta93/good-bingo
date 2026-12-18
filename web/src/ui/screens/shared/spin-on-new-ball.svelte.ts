const SPIN_MS = 1800;

export function spinOnNewBall(drawnCount: () => number): { readonly spinning: boolean } {
  let spinning = $state(false);
  let previous = drawnCount();

  $effect(() => {
    const count = drawnCount();
    const grew = count > previous;
    previous = count;
    if (!grew) return;
    spinning = true;
    const timer = setTimeout(() => (spinning = false), SPIN_MS);
    return () => clearTimeout(timer);
  });

  return {
    get spinning() {
      return spinning;
    },
  };
}
