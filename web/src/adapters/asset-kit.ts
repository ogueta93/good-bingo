const sprites = import.meta.glob<string>('$kit/Sprites_x4/sym_*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

const enabled = import.meta.env.VITE_ASSET_KIT !== 'off';

const byName = new Map(
  Object.entries(sprites).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]),
);

export function kitSprite(name: string): string | undefined {
  return enabled ? byName.get(name) : undefined;
}

export function hasAssetKit(): boolean {
  return enabled && byName.size > 0;
}
