/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CAL_LINK?: string;
  readonly VITE_API_ORIGIN?: string;
  readonly VITE_PILOT_DASHBOARD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
