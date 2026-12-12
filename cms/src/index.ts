import type { Core } from '@strapi/strapi';

/**
 * Izin baca publik (Public role) untuk endpoint REST.
 *
 * Situs publik hanya memuat konten berstatus "published" — Strapi otomatis
 * menyembunyikan draft pada REST API saat `draftAndPublish` aktif.
 * Daftar di bawah hanya berisi aksi baca (find/findOne), tanpa create/update/delete.
 */
const PUBLIC_READ_ACTIONS = [
  'api::announcement.announcement.find',
  'api::announcement.announcement.findOne',
  'api::event.event.find',
  'api::event.event.findOne',
  'api::article.article.find',
  'api::article.article.findOne',
  'api::category.category.find',
  'api::category.category.findOne',
  'api::author.author.find',
  'api::author.author.findOne',
  'api::gallery.gallery.find',
  'api::gallery.gallery.findOne',
  'api::pesantren-profile.pesantren-profile.find',
  'api::mission.mission.find',
  'api::mission.mission.findOne',
  'api::teacher.teacher.find',
  'api::teacher.teacher.findOne',
  'api::daily-schedule.daily-schedule.find',
  'api::daily-schedule.daily-schedule.findOne',
  'api::annual-activity.annual-activity.find',
  'api::annual-activity.annual-activity.findOne',
  'api::subject.subject.find',
  'api::subject.subject.findOne',
  'api::extracurricular.extracurricular.find',
  'api::extracurricular.extracurricular.findOne',
  'api::facility.facility.find',
  'api::facility.facility.findOne',
  'api::new-student-info.new-student-info.find',
  'api::site-setting.site-setting.find',
  'api::global.global.find',
  'api::about.about.find',
];

async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (!publicRole) {
    strapi.log.warn('[bootstrap] Role "public" tidak ditemukan, izin baca publik dilewati.');
    return;
  }

  const existing = await strapi.db
    .query('plugin::users-permissions.permission')
    .findMany({ where: { role: publicRole.id } });
  const existingActions = new Set((existing as Array<{ action: string }>).map((p) => p.action));

  const missing = PUBLIC_READ_ACTIONS.filter((action) => !existingActions.has(action));

  for (const action of missing) {
    await strapi.db
      .query('plugin::users-permissions.permission')
      .create({ data: { action, role: publicRole.id } });
  }

  if (missing.length > 0) {
    strapi.log.info(`[bootstrap] Menambahkan ${missing.length} izin baca publik.`);
  }
}

/**
 * Bersihkan file media saat record (`plugin::upload.file`) dihapus.
 *
 * Catatan keputusan (Fase E poin 5): menghapus ENTRI konten (mis. artikel)
 * TIDAK menghapus media-nya — media tetap ada di Media Library dan tetap
 * ada di Media Library (bukan yatim, hanya belum terpakai). File baru dihapus
 * ketika dibuang dari Media Library, yaitu saat lifecycle ini berjalan.
 */
const UPLOAD_MODEL = 'plugin::upload.file';

/**
 * Integrasi realtime: setiap konten (uid `api::*`) dibuat/diubah/dihapus,
 * Strapi memanggil endpoint /api/revalidate di frontend untuk mengosongkan
 * cache SSR. Hasilnya perubahan langsung tampil di situs tanpa menunggu TTL.
 */
const REVALIDATE_PATH = '/api/revalidate';

function frontendRevalidateUrl(): string | null {
  const base = process.env.FRONTEND_INTERNAL_URL || process.env.FRONTEND_URL;
  if (!base) return null;
  return `${base.replace(/\/+$/, '')}${REVALIDATE_PATH}`;
}

async function notifyFrontendRevalidate(strapi: Core.Strapi, uid: string, action: string) {
  const target = frontendRevalidateUrl();
  if (!target) return;
  const secret = process.env.REVALIDATE_SECRET || process.env.PREVIEW_SECRET;
  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(secret ? { 'x-revalidate-secret': secret } : {}),
      },
      body: JSON.stringify({ uid, action }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      strapi.log.warn(`[revalidate] Frontend membalas HTTP ${response.status} untuk ${uid}.`);
    }
  } catch (error) {
    strapi.log.warn(`[revalidate] Tidak dapat menghubungi frontend untuk ${uid}: ${(error as Error).message}`);
  }
}

/**
 * Model non-`api::` yang juga harus memicu invalidasi cache — mis. perubahan
 * file di Media Library (`plugin::upload.file`), karena URL media bisa ikut
 * berubah walau tidak ada entri konten yang disunting.
 */
const REVALIDATE_EXTRA_MODELS = new Set<string>([UPLOAD_MODEL]);

function scheduleRevalidate(strapi: Core.Strapi, uid: string, action: string) {
  if (!uid.startsWith('api::') && !REVALIDATE_EXTRA_MODELS.has(uid)) return;
  // Lifecycle berjalan di dalam transaksi; beri jeda singkat agar transaksi
  // commit dulu, baru frontend membaca data terbaru.
  setTimeout(() => {
    void notifyFrontendRevalidate(strapi, uid, action);
  }, 500);
}

function collectObjectVariants(file: Record<string, any>): Array<Record<string, any>> {
  const variants: Array<Record<string, any>> = [file];
  const formats = file?.formats;
  if (formats && typeof formats === 'object') {
    for (const value of Object.values(formats)) {
      if (value && typeof value === 'object') variants.push(value as Record<string, any>);
    }
  }
  return variants;
}

async function cleanupUploadedMedia(strapi: Core.Strapi, where: Record<string, any>) {
  try {
    const provider: any = strapi.plugin('upload')?.provider;
    if (!provider || typeof provider.delete !== 'function') {
      strapi.log.warn('[upload-cleanup] Provider upload tidak mendukung delete(), file media dilewati.');
      return;
    }

    const file: any = await strapi.db.query(UPLOAD_MODEL).findOne({ where });
    if (!file) return;

    const variants = collectObjectVariants(file);
    for (const variant of variants) {
      try {
        await provider.delete(variant);
      } catch (error) {
        strapi.log.warn(
          `[upload-cleanup] Gagal menghapus file media (${String(variant?.hash ?? '')}${String(variant?.ext ?? '')}): ${(error as Error).message}`
        );
      }
    }

    strapi.log.info(`[upload-cleanup] ${variants.length} file media dibersihkan untuk file #${file.id}.`);
  } catch (error) {
    // Jangan sampai pembersihan file menggagalkan penghapusan record.
    strapi.log.warn(`[upload-cleanup] Pembersihan dilewati: ${(error as Error).message}`);
  }
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   */
  register({ strapi }: { strapi: Core.Strapi }) {
    strapi.db.lifecycles.subscribe({
      models: [UPLOAD_MODEL],
      async beforeDelete(event) {
        await cleanupUploadedMedia(strapi, (event.params?.where ?? {}) as Record<string, any>);
      },
    });

    // Perubahan Media Library (ganti/unggah/hapus file) juga mengosongkan
    // cache frontend, supaya URL media baru langsung dipakai tanpa TTL.
    strapi.db.lifecycles.subscribe({
      models: [UPLOAD_MODEL],
      async afterCreate() {
        scheduleRevalidate(strapi, UPLOAD_MODEL, 'create');
      },
      async afterUpdate() {
        scheduleRevalidate(strapi, UPLOAD_MODEL, 'update');
      },
      async afterDelete() {
        scheduleRevalidate(strapi, UPLOAD_MODEL, 'delete');
      },
    });

    // Integrasi realtime: beri tahu frontend setiap ada perubahan konten.
    strapi.db.lifecycles.subscribe({
      async afterCreate(event) {
        scheduleRevalidate(strapi, event.model.uid, 'create');
      },
      async afterUpdate(event) {
        scheduleRevalidate(strapi, event.model.uid, 'update');
      },
      async afterDelete(event) {
        scheduleRevalidate(strapi, event.model.uid, 'delete');
      },
    });
  },

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
  },
};
