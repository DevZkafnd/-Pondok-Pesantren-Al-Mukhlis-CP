/**
 * Custom Strapi admin app.
 *
 * Prism (syntax highlighting) sudah di-bundle langsung oleh Strapi,
 * jadi tidak perlu di-import ulang di sini.
 */

import type { StrapiApp } from '@strapi/strapi/admin';

export default {
  config: {
    locales: [],
  },
  bootstrap(app: StrapiApp) {
    // Placeholder: tambahkan konfigurasi admin di sini bila diperlukan.
    void app;
  },
};
