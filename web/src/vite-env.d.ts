/// <reference types="svelte" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SERVER_URL?: string;
  readonly VITE_ASSET_KIT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
