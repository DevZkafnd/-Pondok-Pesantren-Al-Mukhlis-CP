/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_STRAPI_URL: string;
  readonly PUBLIC_R2_URL?: string;
  readonly PUBLIC_CONTENT_SOURCE: string;
  readonly PUBLIC_HIDE_HIGH_RISK_MEDIA: string;
  readonly PUBLIC_SITE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
