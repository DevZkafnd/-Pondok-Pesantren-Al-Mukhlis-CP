#!/usr/bin/env node
/**
 * FASE D — Seed konten teks Pondok Pesantren Al-Mukhlis + tautkan media R2 ke modul CMS.
 *
 * Prinsip:
 *  - Idempotent: setiap record dicocokkan lewat kunci stabil (slug / nama / sortOrder),
 *    lalu di-update; bila belum ada, dibuat. Aman dijalankan berulang tanpa duplikat.
 *  - Media diambil dari Media Library Strapi (hasil Fase C) melalui `hash`
 *    (= key R2 tanpa ekstensi) dan ditautkan sebagai relasi `{ id: <mediaId> }`.
 *  - Sumber teks: "Konten Website Pondok Pesantren Al-Mukhlis (Draf Awal).md".
 *    Typo sumber diperbaiki; makna, nama orang, dan istilah pesantren tidak diubah.
 *  - Data yang belum ada di dokumen dibiarkan kosong (placeholder) dan dilaporkan.
 *  - Kredensial HANYA dibaca dari cms/.env, tidak pernah ditulis di kode.
 *
 * Pemakaian (dari folder `cms/`):
 *   node scripts/seed-content.mjs --dry-run
 *   node scripts/seed-content.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CMS_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const MANIFEST_PATH = path.join(REPO_ROOT, 'aset-terpilih', 'manifest-terpilih.csv');

const LOGO_KEY = 'logo/logo pesantren al mukhlis.jpeg';
const WA_NUMBER = '0853-1769-1903';
const TODAY = new Date().toISOString().slice(0, 10);
const SAMPLE_EVENT_DATE = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');

const log = (...a) => console.log(...a);
const warn = (...a) => console.warn(...a);

const DP_UIDS = new Set([
  'api::announcement.announcement',
  'api::event.event',
  'api::article.article',
  'api::gallery.gallery',
]);

/* ------------------------------------------------------------------ */
/* Util                                                               */
/* ------------------------------------------------------------------ */

function loadEnv() {
  try {
    process.loadEnvFile(path.join(CMS_ROOT, '.env'));
  } catch {
    warn('[env] cms/.env tidak terbaca lewat process.loadEnvFile, mengandalkan environment yang ada.');
  }
}

/** Parser CSV minimal (kutip ganda + koma di dalam field). */
function csvToObjects(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += c;
      continue;
    }
    if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const clean = rows.filter((r) => r.some((v) => String(v).trim() !== ''));
  const header = clean[0].map((h) => h.trim());
  return clean.slice(1).map((cells) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim();
    });
    return obj;
  });
}

/* ------------------------------------------------------------------ */
/* Data konten (bersumber dari dokumen draf awal)                      */
/* ------------------------------------------------------------------ */

const SLOGAN = 'Pendidikan Islami, Untuk Masa Depan Gemilang';
const SITE_NAME = 'Pondok Pesantren Al-Mukhlis';
const ADDRESS =
  'Kp. Panyaungan RT 01 RW 01, Desa Nagrak, Kecamatan Cangkuang, Kabupaten Bandung, Jawa Barat';
const POSTAL_CODE = '40328';

const GREETING =
  'Pondok Pesantren Al-Mukhlis adalah lembaga pendidikan yang mencetak kader pemimpin umat, ' +
  'berwawasan ilmu agama dan ilmu pengetahuan umum, serta berjiwa mandiri dan mukhlisin.';

const HISTORY = [
  'Perjalanan Pondok Pesantren Al-Mukhlis bermula dari seorang pejuang syiar Islam di Kampung Panyaungan bernama Mama Ardiwinata, kakek dari pendiri pesantren, KH. Ahmad Sambas. Sang kakek buyut bercita-cita mendirikan pondok pesantren di wilayah tersebut. Cita-cita itu mulai diwujudkan oleh sang cucu pada tahun 1964, diawali dengan berdirinya Masjid At-Taqwa yang menjadi pusat pembelajaran dan penyebaran agama Islam.',
  'Seiring bertambahnya santri yang mengaji dan kebutuhan akan lembaga naungan, Yayasan Al-Mukhlis Panyaungan dibentuk pada tahun 1993. Madrasah Tsanawiyah Al-Mukhlis didirikan pada tahun 1994, dan lembaga Pondok Pesantren didirikan secara formal pada tahun 1997.',
].join('\n\n');

const VISION =
  'Sebagai lembaga pendidikan pencetak kader pemimpin umat yang berwawasan pengetahuan Islam dan ilmu pengetahuan umum, serta berjiwa mandiri dan mukhlisin.';

const VALUES = `**Misi Utama**

Misi utama yayasan adalah membangun sistem pembinaan umat dan menyelenggarakan sistem pendidikan pondok pesantren berbasis nilai-nilai keislaman, yang berorientasi pada pembentukan karakter akhlakul karimah dan berwawasan global, sehingga lahir generasi muslim yang mukhlisin, mandiri, dan berjiwa sosial serta bermanfaat bagi umat secara luas (khairu ummah). Secara operasional, misi ini diwujudkan melalui empat poin pada bagian Misi.

**Empat Nilai Utama**

- **Berilmu** — Menuntut ilmu dengan sungguh-sungguh
- **Berakhlak** — Berakhlak mulia dalam kehidupan sehari-hari
- **Mandiri** — Mandiri, disiplin, dan bertanggung jawab
- **Bermanfaat** — Bermanfaat bagi agama, bangsa, dan umat

**Nilai Dasar**

| Aspek | Nilai |
| --- | --- |
| Motivasi | Tauhid, dakwah, dan jihad |
| Kinerja | Amanah dan profesional |
| Perilaku | Sesuai Al-Qur'an dan As-Sunnah |
| Komunikasi | Baik sangka, silaturahmi, tabayyun |
| Budaya | Ukhuwah, islah, solusi, sinergi |
| Respon | Disiplin dan tepat waktu |
| Estetika | Bersih, sehat, rapi, indah, dan aman |
| Organisasi | Transparan, rapi, profesional |
| Pelayanan | Terpercaya dan memuaskan |
| Reputasi | Sekolah Islam model |
| Lulusan | Muslim yang saleh, cerdas, kreatif, dan pembelajar |

**Empat Pilar Nilai Pendidikan**

- **Panca Jiwa:** keikhlasan, kesederhanaan, kemandirian, ukhuwah Islamiyah, dan kebebasan.
- **Panca Jangka:** pendidikan dan pengajaran, kaderisasi, pergedungan, penggalian dana (Khizanatullah), dan kesejahteraan.
- **Panca Bina:** bertakwa kepada Allah SWT, berakhlak mulia, berbadan sehat, berpengetahuan luas, serta kreatif dan terampil.
- **Panca Dharma:** ibadah kepada Tuhan Yang Maha Kuasa, ilmu yang berguna di masyarakat, kader umat, dakwah Islamiyah, serta cinta tanah air dan berwawasan nusantara.

**Motto Yayasan**

Satu dalam akidah, berjamaah dalam ibadah dan perjuangan, maju bersama dalam ukhuwah Islamiyah.

**Motto Santri**

Ma'rifatullah, ilmu yang amaliah, amal yang ilmiah.`;

const MISSIONS = [
  'Membangun dan mengembangkan sistem pendidikan pondok pesantren sebagai media pembentuk generasi unggul (khairu ummah).',
  'Membangun sistem pengembangan sosial ekonomi keumatan yang dijalankan secara profesional.',
  'Membangun sistem pengelolaan dan pengembangan tanah wakaf untuk kemaslahatan umat.',
  'Berperan serta dalam pembangunan dan pengabdian umat, kemasyarakatan, dan kebangsaan NKRI.',
];

/** [mulai, kegiatan] — jadwal poster (dipakai sesuai keputusan pengelola). */
const DAILY_SCHEDULE = [
  ['03.45', 'Tahajud dan Qiyamul Lail'],
  ['04.30', 'Shubuh berjamaah'],
  ['05.30', 'Mengaji bersama'],
  ['06.30', 'Kebersihan'],
  ['08.00', 'Sekolah / KBM'],
  ['09.20', 'Istirahat dan makan pagi'],
  ['10.10', 'Sekolah / KBM'],
  ['12.00', 'Dzuhur berjamaah dan istirahat'],
  ['13.30', 'Ekstrakurikuler'],
  ['15.00', 'Ashar berjamaah'],
  ['15.30', 'Olahraga dan peminatan'],
  ['16.30', 'Kebersihan dan makan sore'],
  ['17.30', 'Maghrib berjamaah'],
  ['18.30', 'Doa dan mengaji bersama'],
  ['20.00', 'Isya berjamaah'],
  ['20.30', 'Muwajahah'],
  ['21.30', 'Mufrodat dan perbaikan bahasa'],
  ['22.00', 'Pengabsenan malam dan istirahat'],
];

const MONTHLY_ACTIVITIES = [
  'Khataman Al-Qur\'an',
  'Pengajian Kitab Bulanan',
  'Manaqiban',
  'Evaluasi Belajar',
  'Bakti Sosial',
];

/** [nama, foto R2 (key lengkap, boleh null)] */
const YEARLY_ACTIVITIES = [
  ['Peringatan Hari Besar Islam (PHBI)', 'kegiatan/acara-malam.webp'],
  ['Haflah Akhirussanah', 'kegiatan/wisuda-program.webp'],
  ['Wisuda Hafalan', null],
  ['Ziarah dan Rihlah', null],
  ['Khutbatul Arsy', 'kegiatan/pelantikan-santri-baru.webp'],
  ['Dauroh Khidmah Al-Ijtima\'iyyah', null],
  ['Maulid Nabi', 'kegiatan/acara-panggung.webp'],
  ['Haol Muassis', null],
  ['Kegiatan Unggulan: Leadership', 'kegiatan/upacara-lapangan.webp'],
  ['Kegiatan Unggulan: Kewirausahaan', 'fasilitas/tik-lab-komputer.webp'],
];

const SUBJECTS = {
  diniyah: [
    'Al-Qur\'an dan Tajwid',
    'Hadits',
    'Aqidah',
    'Fiqih',
    'Akhlak Tasawuf',
    'Nahwu',
    'Shorof',
    'Balaghah',
    'Tafsir',
    'Mushtolah Hadits',
  ],
  umum: ['Matematika', 'IPA', 'IPS', 'Bahasa Indonesia', 'Bahasa Inggris', 'Sejarah', 'Ekonomi', 'Sosiologi'],
  bahasa: ['Bahasa Arab', 'Bahasa Inggris'],
  tahfidz: ['Tahfidz Al-Qur\'an'],
};

/** [nama, foto R2, galeri foto R2[]] */
const EXTRACURRICULARS = [
  ['Pramuka', 'kegiatan/pramuka-01.webp', ['kegiatan/pramuka-02.webp']],
  ['Tahfidzul Qur\'an', 'kegiatan/ujian-setoran.webp', []],
  ['Kaligrafi', null, []],
  ['Pidato (Muhadhoroh)', 'kegiatan/pidato-muhadhoroh.webp', []],
  ['Olahraga', 'kegiatan/pingpong.webp', []],
  ['Panahan', 'kegiatan/panahan-01.webp', ['kegiatan/panahan-02.webp']],
  ['Hadroh / Terbangan', 'kegiatan/pentas-seni.webp', []],
  ['Komputer / IT', 'fasilitas/tik-lab-komputer.webp', []],
  ['Menjahit', null, []],
  ['Berkuda', 'kegiatan/berkuda.webp', []],
  ['Gardening', null, []],
  ['Mujawwadah', null, []],
  ['Pencak Silat', null, []],
];

/** [nama, foto R2] */
const FACILITIES = [
  ['Masjid At-Taqwa', null],
  ['Asrama Santri', null],
  ['Ruang Kelas', 'fasilitas/ruang-kelas.webp'],
  ['Gedung BLK', null],
  ['Aula', 'fasilitas/aula-santri.webp'],
  ['Lapangan', null],
  ['Lingkungan Asri', null],
  ['Kebun dan Urban Farming', null],
  ['Ruang Komputer', 'fasilitas/tik-lab-komputer.webp'],
  ['Smart TV', null],
];

const TEACHERS = [
  ['H. Valhan Hamdiana Rachman, S.IP, MA', 'Pimpinan', true,
    'Pendidikan: MTs dan MA Ponpes Daarunnajah Cipinang Jakarta, S1 UNPAD, S2 Ohio (nama universitas perlu dikonfirmasi). Jabatan resmi perlu dilengkapi pengelola.'],
  ['Ust. Tantan Mustaniruddin, S.Pd.I', null, false, null],
  ['Ust. Ujang Zakaria, S.Pd.I', null, false, null],
  ['Usth. Mas Aam Amalia Ulfa, S.Pd.I', null, false, null],
  ['Usth. Ai Ratnengsih, S.Pd.I', null, false, null],
  ['Ust. Hafidhuddin', null, false, null],
  ['Usth. Sanda Waffa Shaffyah, S.Pd.I', null, false, null],
  ['Usth. Shofa Halimatussa\'diyyah', null, false, null],
  ['Ust. Abdul Latif', null, false, null],
  ['Usth. Tuti Alawiyyah', null, false, null],
  ['Ust. Mahmud Reza Pahlevi', null, false, null],
  ['Usth. Bilqis Hanifah Aliansyah', null, false, null],
  ['Ust. Mulyadi, S.Sos', null, false, null],
  ['Usth. Sinta Bella', null, false, null],
  ['Ust. Fakhry Abdul Razzaq', null, false, null],
];

const PPDB_EXCERPT =
  'Pendaftaran santri dan santriwati baru Pondok Pesantren Al-Mukhlis tahun ajaran 2027/2028 telah dibuka. ' +
  'Gratis 100% biaya bangunan untuk 20 pendaftar pertama.';

const PPDB_BODY = `Pondok Pesantren Al-Mukhlis membuka Penerimaan Santri Baru (PPDB) untuk tahun ajaran 2027/2028.

**Keunggulan:** 100% gratis biaya bangunan, khusus 20 pendaftar pertama.

**Contact person (WhatsApp):** ${WA_NUMBER}

Persyaratan dan jadwal pendaftaran akan diumumkan oleh panitia pesantren. Silakan unduh poster pada lampiran di bawah untuk informasi awal.`;

const PPDB_DESCRIPTION = `Pendaftaran santri dan santriwati baru Pondok Pesantren Al-Mukhlis untuk tahun ajaran 2027/2028. Program unggulan: **100% gratis biaya bangunan** khusus 20 pendaftar pertama.

Persyaratan dan jadwal pendaftaran akan diumumkan oleh panitia. Untuk informasi lebih lanjut, silakan hubungi panitia melalui WhatsApp.`;

const WISUDA_BODY = `Wisuda program santri dan santriwati Pondok Pesantren Al-Mukhlis. Dokumentasi ini menampilkan para wisudawan bersama pengajar pesantren.

_Artikel contoh: teks lengkap dan tanggal kegiatan menunggu konfirmasi pengelola pesantren._`;

const KULIAH_UMUM_BODY = `Kuliah umum di aula Pondok Pesantren Al-Mukhlis, dihadiri panitia dan tamu undangan.

_Artikel contoh: teks lengkap dan tanggal kegiatan menunggu konfirmasi pengelola pesantren._`;

/* ------------------------------------------------------------------ */
/* Seed                                                              */
/* ------------------------------------------------------------------ */

async function main() {
  loadEnv();

  const manifestRows = fs.existsSync(MANIFEST_PATH)
    ? csvToObjects(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : [];
  const manifestByKey = new Map();
  for (const row of manifestRows) {
    const key = String(row.object_key || '').replace(/^\/+/, '');
    if (key) manifestByKey.set(key, row);
  }

  const { compileStrapi, createStrapi } = require('@strapi/strapi');
  process.chdir(CMS_ROOT);

  let appContext;
  try {
    appContext = await compileStrapi();
  } catch {
    warn('[boot] compileStrapi gagal, memakai dist/ yang ada.');
    appContext = { appDir: CMS_ROOT, distDir: path.join(CMS_ROOT, 'dist') };
  }
  if (!fs.existsSync(path.join(appContext.distDir, 'src', 'api'))) {
    appContext = { appDir: CMS_ROOT, distDir: path.join(CMS_ROOT, 'dist') };
  }

  const app = await createStrapi(appContext).load();
  app.log.level = 'error';

  try {
    /* ---------- indeks media dari Media Library (hasil Fase C) ---------- */
    const mediaIndex = new Map();
    const mediaFiles = await app.db.query('plugin::upload.file').findMany({ select: ['id', 'hash'] });
    for (const file of mediaFiles) {
      if (file.hash) mediaIndex.set(file.hash, file.id);
    }

    const noExt = (key) => key.replace(/\.[a-z0-9]+$/i, '');

    // Key R2 lengkap (ber-ekstensi) hasil Fase C: ekstensi diambil dari kolom `file` manifest.
    const fullKey = (key) => {
      const ext = /\.[a-z0-9]+$/i.test(key) ? '' : path.extname(manifestByKey.get(key)?.file || '') || '.webp';
      return `${noExt(key)}${ext}`;
    };

    const img = (key) => {
      if (!key) return null;
      const id = mediaIndex.get(noExt(key));
      if (!id) warn(`[media] tidak ditemukan di Media Library: ${key}`);
      return id ? { id } : null;
    };
    const photoEntry = (key, sortOrder) => {
      const media = img(key);
      if (!media) return null;
      const row = manifestByKey.get(noExt(key));
      return {
        photo: media,
        caption: row?.bagian || null,
        altText: row?.alt_text || null,
        objectKey: fullKey(key),
        sortOrder,
      };
    };
    const photosFor = (keys) =>
      keys
        .map((key, index) => photoEntry(key, index + 1))
        .filter((entry) => entry !== null);

    log(`Media Library: ${mediaIndex.size} objek. Manifest: ${manifestByKey.size} entri.`);

    /* ---------- helper upsert ---------- */
    const stats = new Map();
    const record = (moduleName, action) => {
      const current = stats.get(moduleName) || { created: 0, updated: 0 };
      current[action] += 1;
      stats.set(moduleName, current);
    };

    const documentsOf = (uid) =>
      typeof app.documents === 'function' ? app.documents(uid) : globalThis.strapi.documents(uid);

    const findDocumentId = async (uid, where) => {
      const row = await app.db.query(uid).findOne({ where, select: ['id', 'documentId'] });
      return row?.documentId ?? null;
    };

    /** Buat / perbarui satu record collection berdasarkan kunci stabil. */
    async function upsert(uid, moduleName, where, data, options = {}) {
      const documentId = await findDocumentId(uid, where);
      const status = DP_UIDS.has(uid) ? options.status || 'published' : undefined;

      if (documentId) {
        if (DRY_RUN) {
          record(moduleName, 'updated');
          return documentId;
        }
        await documentsOf(uid).update({ documentId, data, ...(status ? { status } : {}) });
        record(moduleName, 'updated');
        return documentId;
      }

      if (DRY_RUN) {
        record(moduleName, 'created');
        return null;
      }
      const created = await documentsOf(uid).create({ data, ...(status ? { status } : {}) });
      record(moduleName, 'created');
      return created?.documentId ?? null;
    }

    /** Buat / perbarui singleton. */
    async function upsertSingle(uid, moduleName, data) {
      const existing = await app.db.query(uid).findOne({ select: ['id', 'documentId'] });
      if (existing?.documentId) {
        if (DRY_RUN) {
          record(moduleName, 'updated');
          return;
        }
        await documentsOf(uid).update({ documentId: existing.documentId, data });
        record(moduleName, 'updated');
        return;
      }
      if (DRY_RUN) {
        record(moduleName, 'created');
        return;
      }
      await documentsOf(uid).create({ data });
      record(moduleName, 'created');
    }

    const entityId = async (uid, where) => {
      const row = await app.db.query(uid).findOne({ where, select: ['id'] });
      return row?.id ?? null;
    };

    /* ---------- singleton: Pesantren Profile ---------- */
    await upsertSingle('api::pesantren-profile.pesantren-profile', 'pesantren-profile', {
      name: SITE_NAME,
      slogan: SLOGAN,
      greeting: GREETING,
      address: ADDRESS,
      postalCode: POSTAL_CODE,
      nspp: '510032040374',
      nsmMts: '121232040021',
      nsmMa: '131232040074',
      foundedYear: '1964',
      landStatus: 'Wakaf',
      landArea: '± 13.770 m²',
      history: HISTORY,
      vision: VISION,
      values: VALUES,
      heroImage: img('banner/banner-beranda.webp'),
      logo: img(LOGO_KEY),
      seo: {
        metaTitle: `Profil ${SITE_NAME}`,
        metaDescription:
          'Sejarah, visi, misi, nilai, fasilitas, pengasuh, dan pengajar Pondok Pesantren Al-Mukhlis.',
      },
    });

    /* ---------- singleton: Global ---------- */
    await upsertSingle('api::global.global', 'global', {
      siteName: SITE_NAME,
      siteDescription:
        'Website informasi dan edukasi Pondok Pesantren Al-Mukhlis: profil, program pendidikan, agenda, berita, dan penerimaan santri baru.',
      favicon: img(LOGO_KEY),
      defaultSeo: {
        metaTitle: SITE_NAME,
        metaDescription: 'Website informasi dan edukasi Pondok Pesantren Al-Mukhlis.',
      },
    });

    /* ---------- singleton: Kontak & Situs ---------- */
    await upsertSingle('api::site-setting.site-setting', 'site-setting', {
      siteName: SITE_NAME,
      tagline: SLOGAN,
      whatsappNumber: WA_NUMBER,
      whatsappMessage: `Assalamualaikum, saya ingin bertanya mengenai ${SITE_NAME}.`,
      committeeWhatsapp: WA_NUMBER,
      address: ADDRESS,
      postalCode: POSTAL_CODE,
      phone: '+62 22 520 1317',
      latitude: null,
      longitude: null,
      mapEmbedUrl: null,
      facebook: 'https://www.facebook.com/PondokPesantrenAlMukhlis',
      instagram: 'https://www.instagram.com/ponpesalmukhlisofficial',
      tiktok: 'https://www.tiktok.com/@pondokpesantrenal-mukhlis',
      logo: img(LOGO_KEY),
      favicon: img(LOGO_KEY),
      footerNote: 'Website informasi dan edukasi Pondok Pesantren Al-Mukhlis.',
      seo: {
        metaTitle: `Kontak ${SITE_NAME}`,
        metaDescription: 'Kontak, alamat, peta, dan media sosial Pondok Pesantren Al-Mukhlis.',
      },
    });

    /* ---------- singleton: Info Santri Baru ---------- */
    await upsertSingle('api::new-student-info.new-student-info', 'new-student-info', {
      academicYear: '2027/2028',
      isOpen: true,
      promo: '100% gratis biaya bangunan, khusus 20 pendaftar pertama',
      description: PPDB_DESCRIPTION,
      requirements: [],
      howToRegister: null,
      committeeName: null,
      committeeWhatsapp: WA_NUMBER,
      poster: img('poster/poster-ppdb.webp'),
      seo: {
        metaTitle: `Penerimaan Santri Baru 2027/2028 - ${SITE_NAME}`,
        metaDescription:
          'Informasi penerimaan santri baru Pondok Pesantren Al-Mukhlis tahun ajaran 2027/2028.',
      },
    });

    /* ---------- Misi ---------- */
    for (let i = 0; i < MISSIONS.length; i += 1) {
      await upsert('api::mission.mission', 'mission', { sortOrder: i + 1 }, {
        text: MISSIONS[i],
        sortOrder: i + 1,
      });
    }

    /* ---------- Jadwal harian ---------- */
    for (let i = 0; i < DAILY_SCHEDULE.length; i += 1) {
      const [startTime, activity] = DAILY_SCHEDULE[i];
      const endTime = DAILY_SCHEDULE[i + 1]?.[0] ?? null;
      await upsert('api::daily-schedule.daily-schedule', 'daily-schedule', { sortOrder: i + 1 }, {
        startTime,
        endTime,
        activity,
        sortOrder: i + 1,
      });
    }

    /* ---------- Kegiatan bulanan & tahunan ---------- */
    for (let i = 0; i < MONTHLY_ACTIVITIES.length; i += 1) {
      const name = MONTHLY_ACTIVITIES[i];
      await upsert('api::annual-activity.annual-activity', 'annual-activity', { name }, {
        name,
        period: 'bulanan',
        description: null,
        photo: null,
        sortOrder: i + 1,
      });
    }
    for (let i = 0; i < YEARLY_ACTIVITIES.length; i += 1) {
      const [name, photoKey] = YEARLY_ACTIVITIES[i];
      await upsert('api::annual-activity.annual-activity', 'annual-activity', { name }, {
        name,
        period: 'tahunan',
        description: null,
        photo: photoKey ? img(photoKey) : null,
        sortOrder: i + 1,
      });
    }

    /* ---------- Mata pelajaran (tujuan/materi belum ada di dokumen) ---------- */
    let subjectOrder = 0;
    for (const [group, names] of Object.entries(SUBJECTS)) {
      for (const name of names) {
        subjectOrder += 1;
        await upsert('api::subject.subject', 'subject', { name, group }, {
          name,
          group,
          goal: null,
          material: null,
          sortOrder: subjectOrder,
        });
      }
    }

    /* ---------- Ekstrakurikuler ---------- */
    for (let i = 0; i < EXTRACURRICULARS.length; i += 1) {
      const [name, photoKey, galleryKeys] = EXTRACURRICULARS[i];
      await upsert('api::extracurricular.extracurricular', 'extracurricular', { name }, {
        name,
        schedule: null,
        description: null,
        photo: photoKey ? img(photoKey) : null,
        gallery: galleryKeys.map((key) => img(key)).filter(Boolean),
        sortOrder: i + 1,
      });
    }

    /* ---------- Fasilitas ---------- */
    for (let i = 0; i < FACILITIES.length; i += 1) {
      const [name, photoKey] = FACILITIES[i];
      await upsert('api::facility.facility', 'facility', { name }, {
        name,
        description: null,
        photo: photoKey ? img(photoKey) : null,
        sortOrder: i + 1,
      });
    }

    /* ---------- Pengasuh & pengajar (nama + peran, tanpa foto individu) ---------- */
    for (let i = 0; i < TEACHERS.length; i += 1) {
      const [name, role, isLeader, bio] = TEACHERS[i];
      await upsert('api::teacher.teacher', 'teacher', { name }, {
        name,
        role,
        isLeader,
        bio,
        photo: null,
        needsConfirmation: false,
        sortOrder: i + 1,
      });
    }

    /* ---------- Kategori artikel ---------- */
    const categories = [
      ['Berita', 'berita', 'Berita kegiatan pesantren'],
      ['Edukasi', 'edukasi', 'Artikel edukasi pesantren'],
    ];
    for (const [name, slug, description] of categories) {
      await upsert('api::category.category', 'category', { slug }, { name, slug, description });
    }
    const beritaCategoryId = DRY_RUN ? null : await entityId('api::category.category', { slug: 'berita' });
    const edukasiCategoryId = DRY_RUN ? null : await entityId('api::category.category', { slug: 'edukasi' });

    /* ---------- Pengumuman ---------- */
    await upsert('api::announcement.announcement', 'announcement', { slug: 'penerimaan-santri-baru-2027-2028' }, {
      title: 'Penerimaan Santri Baru Tahun Ajaran 2027/2028',
      slug: 'penerimaan-santri-baru-2027-2028',
      excerpt: PPDB_EXCERPT,
      body: PPDB_BODY,
      date: TODAY,
      isHighlight: true,
      highlightImage: img('poster/poster-ppdb.webp'),
      attachments: [img('poster/poster-ppdb.webp'), img('poster/poster-profil-ponpes.webp')].filter(Boolean),
      sortOrder: 1,
    });
    await upsert('api::announcement.announcement', 'announcement', { slug: 'contoh-pengumuman-kegiatan-pesantren' }, {
      title: 'Contoh: Pengumuman Kegiatan Pesantren',
      slug: 'contoh-pengumuman-kegiatan-pesantren',
      excerpt: 'Contoh pengumuman untuk uji coba alur tulis, pratinjau, dan terbit di CMS.',
      body: 'Ini contoh pengumuman untuk menguji alur kerja CMS (tulis → simpan draf → pratinjau → terbitkan). Silakan ganti dengan informasi resmi pesantren atau hapus bila tidak diperlukan.',
      date: TODAY,
      isHighlight: false,
      highlightImage: null,
      attachments: [],
      sortOrder: 2,
    });

    /* ---------- Agenda ---------- */
    await upsert('api::event.event', 'event', { slug: 'halal-bihalal-wali-santri-dan-pengurus' }, {
      title: 'Halal Bihalal Wali Santri dan Pengurus',
      slug: 'halal-bihalal-wali-santri-dan-pengurus',
      startDate: '2024-05-12',
      endDate: null,
      time: null,
      location: SITE_NAME,
      description:
        'Halal Bihalal keluarga besar Pondok Pesantren Al-Mukhlis bersama wali santri dan pengurus. Arsip agenda yang telah terlaksana.',
      cover: img('poster/poster-halal-bihalal-2024.webp'),
    });
    await upsert('api::event.event', 'event', { slug: 'contoh-agenda-kegiatan-pesantren' }, {
      title: 'Contoh: Agenda Kegiatan Pesantren',
      slug: 'contoh-agenda-kegiatan-pesantren',
      startDate: SAMPLE_EVENT_DATE,
      endDate: null,
      time: null,
      location: SITE_NAME,
      description:
        'Contoh agenda untuk menguji kalender bulanan dan alur terbit konten. Silakan ganti dengan agenda resmi pesantren atau hapus.',
      cover: null,
    });

    /* ---------- Artikel ---------- */
    await upsert('api::article.article', 'article', { slug: 'wisuda-program-santri-dan-santriwati' }, {
      title: 'Wisuda Program Santri dan Santriwati',
      slug: 'wisuda-program-santri-dan-santriwati',
      description: 'Dokumentasi wisuda program santri dan santriwati Pondok Pesantren Al-Mukhlis.',
      content: WISUDA_BODY,
      tags: 'Kegiatan, Wisuda',
      cover: img('kegiatan/wisuda-program.webp'),
      category: beritaCategoryId ? { id: beritaCategoryId } : null,
    });
    await upsert('api::article.article', 'article', { slug: 'kuliah-umum' }, {
      title: 'Kuliah Umum',
      slug: 'kuliah-umum',
      description: 'Kuliah umum di aula Pondok Pesantren Al-Mukhlis bersama panitia dan tamu undangan.',
      content: KULIAH_UMUM_BODY,
      tags: 'Kegiatan, Kuliah Umum',
      cover: img('kegiatan/kuliah-umum.webp'),
      category: beritaCategoryId ? { id: beritaCategoryId } : null,
    });
    await upsert('api::article.article', 'article', { slug: 'contoh-artikel-edukasi-pesantren' }, {
      title: 'Contoh: Artikel Edukasi Pesantren',
      slug: 'contoh-artikel-edukasi-pesantren',
      description: 'Contoh artikel edukasi untuk uji coba alur tulis, pratinjau, dan terbit di CMS.',
      content:
        'Contoh artikel edukasi untuk menguji alur kerja CMS (tulis → simpan draf → pratinjau → terbitkan).\n\n_Silakan ganti dengan artikel dari ustadz/ustadzah pesantren atau hapus bila tidak diperlukan._',
      tags: 'Edukasi',
      cover: null,
      category: edukasiCategoryId ? { id: edukasiCategoryId } : null,
    }, { status: 'draft' });

    /* ---------- Galeri foto ---------- */
    const KEGIATAN_PHOTOS = manifestRows
      .map((row) => String(row.object_key || ''))
      .filter((key) => key.startsWith('kegiatan/'));

    const galleries = [
      {
        slug: 'fasilitas-pondok-pesantren',
        title: 'Fasilitas Pondok Pesantren',
        category: 'fasilitas',
        description: 'Dokumentasi sarana dan prasarana pesantren.',
        cover: 'fasilitas/ruang-kelas.webp',
        photos: [
          'fasilitas/ruang-kelas.webp',
          'fasilitas/ruang-mengaji.webp',
          'fasilitas/tik-lab-komputer.webp',
          'fasilitas/aula-santri.webp',
        ],
        sortOrder: 1,
      },
      {
        slug: 'kegiatan-santri',
        title: 'Kegiatan Santri',
        category: 'kegiatan',
        description: 'Dokumentasi kegiatan harian, ekstrakurikuler, dan acara pesantren.',
        cover: 'kegiatan/wisuda-program.webp',
        photos: KEGIATAN_PHOTOS,
        sortOrder: 2,
      },
      {
        slug: 'banner-halaman',
        title: 'Banner Halaman',
        category: 'lainnya',
        description: 'Foto banner yang dipakai pada header halaman website.',
        cover: 'banner/banner-beranda.webp',
        photos: [
          'banner/banner-beranda.webp',
          'banner/banner-profil.webp',
          'banner/banner-program.webp',
          'banner/banner-agenda-berita.webp',
        ],
        sortOrder: 3,
      },
      {
        slug: 'keluarga-besar-pondok-pesantren',
        title: 'Keluarga Besar Pondok Pesantren Al-Mukhlis',
        category: 'lainnya',
        description: 'Foto keluarga besar Pondok Pesantren Al-Mukhlis.',
        cover: 'orang/keluarga-besar.webp',
        photos: ['orang/keluarga-besar.webp'],
        sortOrder: 4,
      },
      {
        slug: 'pimpinan-dan-pengajar',
        title: 'Pimpinan dan Pengajar',
        category: 'lainnya',
        description:
          'Foto bersama pimpinan dan pengajar Pondok Pesantren Al-Mukhlis. Belum ada foto individu; perlu persetujuan masing-masing pengajar.',
        cover: 'orang/pengajar.webp',
        photos: ['orang/pengajar.webp'],
        sortOrder: 5,
      },
    ];

    for (const gallery of galleries) {
      await upsert('api::gallery.gallery', 'gallery', { slug: gallery.slug }, {
        title: gallery.title,
        slug: gallery.slug,
        category: gallery.category,
        description: gallery.description,
        cover: img(gallery.cover),
        photos: photosFor(gallery.photos),
        sortOrder: gallery.sortOrder,
      });
    }

    /* ---------- Ringkasan pemakaian media ---------- */
    const usedKeys = new Set();
    const collect = (value) => {
      if (!value) return;
      if (Array.isArray(value)) {
        value.forEach(collect);
        return;
      }
      if (typeof value === 'string') {
        usedKeys.add(noExt(value));
        return;
      }
      if (typeof value === 'object') {
        if (typeof value.objectKey === 'string') usedKeys.add(noExt(value.objectKey));
        if (typeof value.id === 'number') {
          for (const [hash, id] of mediaIndex) {
            if (id === value.id) usedKeys.add(hash);
          }
        }
        return;
      }
    };
    // Media yang dipakai tersebar di banyak field; hitung dari daftar key yang kita pakai.
    const referencedKeys = [
      'banner/banner-beranda.webp',
      'banner/banner-profil.webp',
      'banner/banner-program.webp',
      'banner/banner-agenda-berita.webp',
      LOGO_KEY,
      'poster/poster-ppdb.webp',
      'poster/poster-halal-bihalal-2024.webp',
      'poster/poster-profil-ponpes.webp',
      'orang/keluarga-besar.webp',
      'orang/pengajar.webp',
      'fasilitas/ruang-kelas.webp',
      'fasilitas/ruang-mengaji.webp',
      'fasilitas/tik-lab-komputer.webp',
      'fasilitas/aula-santri.webp',
      ...KEGIATAN_PHOTOS.map((key) => (/\.[a-z0-9]+$/i.test(key) ? key : `${key}.webp`)),
    ];
    referencedKeys.forEach(collect);
    const unused = [...mediaIndex.keys()].filter((hash) => !usedKeys.has(hash) && !usedKeys.has(noExt(hash)));

    /* ---------- Laporan ---------- */
    log(`\n=== Ringkasan Fase D (${DRY_RUN ? 'DRY-RUN' : 'tulis'}) ===`);
    for (const [moduleName, value] of stats) {
      log(`  ${moduleName.padEnd(20)} dibuat=${value.created} diperbarui=${value.updated}`);
    }
    const totalCreated = [...stats.values()].reduce((sum, v) => sum + v.created, 0);
    const totalUpdated = [...stats.values()].reduce((sum, v) => sum + v.updated, 0);
    log(`  ${'TOTAL'.padEnd(20)} dibuat=${totalCreated} diperbarui=${totalUpdated}`);
    log(`  Media Library: ${mediaIndex.size} objek; dipakai seed: ${usedKeys.size}`);
    if (unused.length) {
      warn(`  [!] Objek Media Library belum ditautkan: ${unused.join(', ')}`);
    }
  } finally {
    await app.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
