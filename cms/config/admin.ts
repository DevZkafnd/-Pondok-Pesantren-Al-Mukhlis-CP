import type { Core } from '@strapi/strapi';

/**
 * URL frontend dipakai untuk tombol "Pratinjau" di Content Manager.
 * Bisa diatur lewat env FRONTEND_URL (mis. https://almukhlis.ac.id saat produksi).
 */
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4321';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET')!,
  },
  apiToken: {
    salt: env('API_TOKEN_SALT')!,
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT')!,
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY')!,
  },
  /**
   * Tombol "Pratinjau" (Preview) pada Content Manager.
   *
   * Membuka halaman /pratinjau di frontend dengan membawa uid + documentId +
   * PREVIEW_SECRET, sehingga pengelola dapat melihat versi DRAFT/non-publish
   * sebelum menekan "Publish" — tanpa perlu build/deploy ulang.
   */
  preview: {
    enabled: true,
    config: {
      allowedOrigins: [FRONTEND_URL],
      handler: (uid, { documentId, locale, status }) => {
        const params = new URLSearchParams({ uid, documentId });
        if (status) params.set('status', String(status));
        if (locale) params.set('locale', String(locale));
        if (process.env.PREVIEW_SECRET) params.set('secret', process.env.PREVIEW_SECRET);
        return `${FRONTEND_URL}/pratinjau?${params.toString()}`;
      },
    },
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
    docLinks: env.bool('FLAG_DOC_LINKS', true),
  },
});

export default config;
