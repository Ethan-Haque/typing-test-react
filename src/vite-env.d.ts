/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_ENDPOINT: string;
  readonly VITE_WORD_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
