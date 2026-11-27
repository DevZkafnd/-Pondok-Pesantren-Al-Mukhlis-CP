import type { Core } from '@strapi/strapi';

const r2PublicOrigin =
  process.env.UPLOAD_PROVIDER === 'aws-s3' && process.env.R2_PUBLIC_URL
    ? new URL(process.env.R2_PUBLIC_URL).origin
    : undefined;

const config: Core.Config.Middlewares = [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            ...(r2PublicOrigin ? [r2PublicOrigin] : []),
          ],
          'media-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            ...(r2PublicOrigin ? [r2PublicOrigin] : []),
          ],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  'strapi::cors',
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  // Custom middleware to transform media URLs when the R2 provider is enabled.
  {
    name: 'global::media-url-transform',
    config: {},
  },
  // Custom middleware to disable cache in development
  {
    name: 'global::no-cache',
    config: {},
  },
];

export default config;
