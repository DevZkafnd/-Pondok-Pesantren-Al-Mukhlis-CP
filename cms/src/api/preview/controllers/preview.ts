/**
 * preview controller.
 *
 * Mengembalikan versi DRAFT sebuah entry untuk keperluan tombol "Pratinjau" di CMS.
 * Hanya bisa diakses bila `?secret=` cocok dengan env PREVIEW_SECRET.
 */

import type { Core } from '@strapi/strapi';

const ALLOWED_UIDS = [
  'api::announcement.announcement',
  'api::event.event',
  'api::article.article',
  'api::gallery.gallery',
  'api::pesantren-profile.pesantren-profile',
  'api::mission.mission',
  'api::teacher.teacher',
  'api::daily-schedule.daily-schedule',
  'api::annual-activity.annual-activity',
  'api::subject.subject',
  'api::extracurricular.extracurricular',
  'api::facility.facility',
  'api::new-student-info.new-student-info',
  'api::site-setting.site-setting',
];

async function fetchDraft(strapi: Core.Strapi, uid: string, documentId: string) {
  const documents = (strapi as unknown as { documents: (uid: string) => any }).documents(uid);
  const isSingleton = documentId === 'singleton';

  const attempts: Array<Record<string, unknown>> = isSingleton
    ? [{ status: 'draft', populate: '*' }, { populate: '*' }]
    : [
        { documentId, status: 'draft', populate: '*' },
        { documentId, populate: '*' },
      ];

  let lastError: unknown = null;
  for (const params of attempts) {
    try {
      const result = isSingleton
        ? await documents.findFirst(params)
        : await documents.findOne(params);
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError;
  return null;
}

export default {
  async findOne(ctx: any) {
    const secret = process.env.PREVIEW_SECRET;
    const provided = ctx.query?.secret;

    if (!secret || provided !== secret) {
      return ctx.unauthorized('Secret pratinjau tidak valid.');
    }

    const { uid, documentId } = ctx.params;

    if (!ALLOWED_UIDS.includes(uid)) {
      return ctx.badRequest(`UID "${uid}" tidak diizinkan untuk pratinjau.`);
    }

    try {
      const data = await fetchDraft(strapi, uid, documentId);
      if (!data) {
        return ctx.notFound('Entry pratinjau tidak ditemukan.');
      }
      ctx.body = { data };
    } catch (error) {
      strapi.log.error(`[preview] gagal memuat ${uid}/${documentId}: ${(error as Error).message}`);
      return ctx.badRequest('Gagal memuat pratinjau.');
    }
  },
};
