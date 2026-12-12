import seed from '../../../docs/content-source/konten-seed.json';
import { getStrapiMediaUrl, rewriteContentMediaUrls } from '@/lib/media';
import {
  getAnnualActivities,
  getAnnouncements,
  getAnnouncementBySlugResult,
  getArticles,
  getArticleBySlugResult,
  getDailySchedule,
  getEvents,
  getEventBySlugResult,
  getExtracurriculars,
  getFacilities,
  getGalleries,
  getMissions,
  getNewStudentInfo,
  getProfile as getStrapiProfile,
  getSiteSettings,
  getSubjects,
  getTeachers,
  type Announcement,
  type Article,
  type AnnualActivity,
  type Extracurricular as StrapiExtracurricular,
  type EventItem,
  type Subject as StrapiSubject,
} from '@/lib/strapi';
import { escapeHtml, htmlBlocks, plainText, richTextToHtml } from '@/lib/utils';

export type ContentSeed = typeof seed;
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends null
        ? string | null
        : T extends Array<infer Item>
          ? Widen<Item>[]
          : T extends object
            ? { [Key in keyof T]: Widen<T[Key]> }
            : T;
export type Site = Widen<ContentSeed['situs']>;
export type Profile = Widen<ContentSeed['profil']>;
export type FacilityGroup = Widen<ContentSeed['fasilitas']['kelompok'][number]>;
export type Teacher = Widen<ContentSeed['pengajar']['daftar'][number]>;
export type AgendaSeed = ContentSeed['agenda'][number];
export type AnnouncementSeed = ContentSeed['pengumuman'][number];
export type ArticleSeed = ContentSeed['artikel'][number];
export type Subject = Widen<ContentSeed['program']['pelajaran'][number]['mapel'][number]>;

/**
 * Bentuk data program yang dipakai halaman. Baik jalur CMS maupun jalur seed
 * menghasilkan tipe yang SAMA ini (lihat docs/panduan-alur-data.md).
 */
export interface ProgramDailyItem {
  jam: string;
  kegiatan: string;
}

export interface ProgramActivityItem {
  nama: string;
  keterangan: string | null; // HTML
  foto: string | null;
}

export interface ProgramSubjectItem {
  nama: string;
  tujuan: string | null;
  materi: string | null; // HTML
}

export interface ProgramSubjectGroup {
  kelompok: string;
  mapel: ProgramSubjectItem[];
}

export interface ProgramExtracurricularItem {
  nama: string;
  foto: string[];
  foto_dugaan?: boolean;
}

export interface Program {
  gambaran: string;
  harian: ProgramDailyItem[];
  harian_foto: string[];
  bulanan: ProgramActivityItem[];
  tahunan: ProgramActivityItem[];
  pelajaran: ProgramSubjectGroup[];
  pelajaran_foto: string[];
  ekstrakurikuler: ProgramExtracurricularItem[];
  ekstrakurikuler_catatan: string | null;
  dokumentasi_kegiatan: string[];
  unggulan: string[];
}

export interface ExtracurricularDetail {
  nama: string;
  slug: string;
  jadwal: string | null;      // HTML
  keterangan: string | null;  // HTML
  foto: string[];
  foto_dugaan: boolean;
  contoh: boolean;
}

export interface GalleryAlbumPhoto {
  src: string;
  alt: string;
}

export interface GalleryAlbum {
  judul: string;
  slug: string;
  kategori: string;
  keterangan: string | null;
  cover: string | null;
  foto: GalleryAlbumPhoto[];
}

export interface ArticlePageItem {
  judul: string;
  slug: string;
  kategori: string;
  ringkasan: string;
  isi: string; // HTML (markdown Strapi sudah dirender; gambar dipertahankan)
  tanggal: string;
  penulis: string | null;
  foto: string | null;
  contoh: boolean;
}

export interface AnnouncementPageItem {
  judul: string;
  slug: string;
  ringkasan: string;
  isi: string; // HTML
  tanggal: string;
  sorotan: boolean;
  contoh: boolean;
  foto: string | null;
  lampiran: Array<{ nama: string; file: string; mediaUrl?: string | null }>;
}

export interface EventPageItem {
  judul: string;
  slug: string;
  tanggal: string;
  tanggal_selesai: string | null;
  waktu: string | null;
  tempat: string | null;
  deskripsi: string | null; // HTML
  foto: string | null;
  contoh: boolean;
}

const dateAtBuild = new Date();
const pad = (value: number) => String(value).padStart(2, '0');
const fallbackWarnings = new Set<string>();

function warnSeedFallback(collection: string, reason: string): void {
  if (fallbackWarnings.has(collection)) return;
  fallbackWarnings.add(collection);
  console.warn(`[content] Strapi ${collection} ${reason}; menggunakan konten seed.`);
}

function dateFromRelativeDay(offset: number): string {
  const date = new Date(Date.UTC(dateAtBuild.getUTCFullYear(), dateAtBuild.getUTCMonth(), dateAtBuild.getUTCDate()));
  date.setUTCDate(date.getUTCDate() + offset);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/**
 * HTML isi konten dari CMS: markdown -> HTML aman, lalu URL media diubah
 * menjadi absolut/publik. Gambar `![](url)` TIDAK dibuang.
 */
function richTextHtml(value?: string | null): string {
  if (!value) return '';
  const html = rewriteContentMediaUrls(richTextToHtml(value));
  const sourceImages =
    (String(value).match(/!\[[^\]]*\]\([^)]*\)/g) || []).length +
    (String(value).match(/<img\b/gi) || []).length;
  const renderedImages = (html.match(/<img\b/gi) || []).length;
  if (sourceImages > renderedImages) {
    console.warn(
      `[content] ${sourceImages - renderedImages} gambar pada rich text tidak ter-render ` +
        `(sumber ${sourceImages}, hasil ${renderedImages}).`,
    );
  }
  return html;
}

/** Blok HTML dari rich text, untuk tampilan per paragraf (mis. timeline sejarah). */
function richTextHtmlBlocks(value?: string | null): string[] {
  return htmlBlocks(richTextHtml(value));
}

/** Paragraf teks polos untuk field bertipe text (bukan markdown). Tidak mengubah isi. */
function plainParagraphs(value?: string | null): string[] {
  if (!value) return [];
  return String(value)
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Ubah array paragraf seed menjadi HTML, agar bentuknya sama dengan jalur CMS. */
function seedParagraphsHtml(paragraphs: string[]): string {
  return paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
}

function mediaFileName(value: string): string {
  const pathname = value.split(/[?#]/, 1)[0];
  return decodeURIComponent(pathname.slice(pathname.lastIndexOf('/') + 1));
}

function mapDailySchedule(item: { startTime: string; endTime?: string | null; activity: string }) {
  const start = item.startTime.slice(0, 5);
  const end = item.endTime?.slice(0, 5);
  return {
    jam: end ? `${start}-${end}` : start,
    kegiatan: item.activity,
  };
}

function mapArticle(item: Article): ArticlePageItem {
  const author = typeof item.author === 'string' ? item.author : item.author?.name;
  return {
    judul: item.title,
    slug: item.slug,
    kategori: item.category?.name || item.tags?.split(',').map((tag) => tag.trim()).find(Boolean) || 'Berita',
    ringkasan: item.description || '',
    isi: richTextHtml(item.content),
    tanggal: item.publishedAt || dateAtBuild.toISOString().slice(0, 10),
    penulis: author?.trim() || 'Redaksi Pesantren',
    foto: getStrapiMediaUrl(item.cover),
    contoh: false,
  };
}

function mapAnnouncement(item: Announcement): AnnouncementPageItem {
  return {
    judul: item.title,
    slug: item.slug,
    ringkasan: item.excerpt || '',
    isi: richTextHtml(item.body),
    tanggal: item.date || dateAtBuild.toISOString().slice(0, 10),
    sorotan: Boolean(item.isHighlight),
    contoh: false,
    foto: getStrapiMediaUrl(item.highlightImage || item.attachments?.[0]),
    lampiran: (item.attachments || []).map((media) => ({
      nama: media.name || media.alternativeText || 'Lampiran',
      file: media.name || media.url,
      mediaUrl: getStrapiMediaUrl(media),
    })),
  };
}

function mapEvent(item: EventItem): EventPageItem {
  return {
    judul: item.title,
    slug: item.slug,
    tanggal: item.startDate || dateAtBuild.toISOString().slice(0, 10),
    tanggal_selesai: item.endDate || null,
    waktu: item.time || null,
    tempat: item.location || null,
    deskripsi: item.description ? richTextHtml(item.description) : null,
    foto: getStrapiMediaUrl(item.cover),
    contoh: false,
  };
}

/* --- Pemetaan jalur seed ke bentuk halaman yang sama (fallback) --- */

interface SeedArticleRow {
  judul: string; slug: string; kategori: string; ringkasan: string; isi: string[];
  tanggal: string; penulis?: string | null; foto?: string | null; contoh?: boolean;
}
interface SeedAnnouncementRow {
  judul: string; slug: string; ringkasan: string; isi: string[]; tanggal: string;
  sorotan?: boolean; contoh?: boolean; foto?: string | null;
  lampiran?: Array<{ nama: string; file: string }>;
}
interface SeedAgendaRow {
  judul: string; slug: string; tanggal: string; waktu?: string | null; tempat?: string | null;
  deskripsi?: string | null; foto?: string | null; contoh?: boolean;
}

function mapSeedArticle(item: SeedArticleRow): ArticlePageItem {
  return {
    judul: item.judul,
    slug: item.slug,
    kategori: item.kategori,
    ringkasan: item.ringkasan,
    isi: seedParagraphsHtml(item.isi),
    tanggal: item.tanggal,
    penulis: item.penulis ?? null,
    foto: item.foto ?? null,
    contoh: Boolean(item.contoh),
  };
}

function mapSeedAnnouncement(item: SeedAnnouncementRow): AnnouncementPageItem {
  return {
    judul: item.judul,
    slug: item.slug,
    ringkasan: item.ringkasan,
    isi: seedParagraphsHtml(item.isi),
    tanggal: item.tanggal,
    sorotan: Boolean(item.sorotan),
    contoh: Boolean(item.contoh),
    foto: item.foto ?? null,
    lampiran: (item.lampiran || []).map((file) => ({ nama: file.nama, file: file.file, mediaUrl: null })),
  };
}

function mapSeedEvent(item: SeedAgendaRow): EventPageItem {
  return {
    judul: item.judul,
    slug: item.slug,
    tanggal: item.tanggal,
    tanggal_selesai: null,
    waktu: item.waktu ?? null,
    tempat: item.tempat ?? null,
    deskripsi: item.deskripsi ? seedParagraphsHtml([item.deskripsi]) : null,
    foto: item.foto ?? null,
    contoh: Boolean(item.contoh),
  };
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function getSitus(): Promise<Site> {
  const [profile, settings] = await Promise.all([getStrapiProfile(), getSiteSettings()]);
  if (!profile && !settings) warnSeedFallback('site settings', 'tidak tersedia');
  return {
    ...seed.situs,
    nama: settings?.siteName || profile?.name || seed.situs.nama,
    nama_pendek: seed.situs.nama_pendek,
    slogan: settings?.tagline || profile?.slogan || seed.situs.slogan,
    lokasi_singkat: profile?.address || settings?.address || seed.situs.lokasi_singkat,
  };
}

export async function getProfil(): Promise<Profile> {
  const [profile, missions] = await Promise.all([getStrapiProfile(), getMissions()]);
  if (!profile && missions.length === 0) warnSeedFallback('profile and missions', 'tidak tersedia');

  const history = richTextHtmlBlocks(profile?.history);
  const missionValues = missions.map((mission) => mission.text.trim()).filter(Boolean);
  const profileValues = richTextHtmlBlocks(profile?.values);
  const visionHtml = profile?.vision ? richTextHtml(profile.vision) : '';
  const seedHistory = seed.profil.sejarah.map((paragraph) => seedParagraphsHtml([paragraph]));
  return {
    ...seed.profil,
    sambutan: profile?.greeting || seed.profil.sambutan,
    sejarah: history.length > 0 ? history : seedHistory,
    sejarah_ringkas: history.length > 0 ? plainText(history[0]) : seed.profil.sejarah_ringkas,
    visi: visionHtml ? plainText(visionHtml) : seed.profil.visi,
    misi_poin: missionValues.length > 0 ? missionValues : seed.profil.misi_poin,
    nilai_utama: profileValues.length > 0
      ? profileValues.map((value, index) => ({
          judul: seed.profil.nilai_utama[index]?.judul || `Nilai ${index + 1}`,
          keterangan: value,
        }))
      : seed.profil.nilai_utama.map((value) => ({
          ...value,
          keterangan: seedParagraphsHtml([value.keterangan]),
        })),
  };
}

export async function getFasilitas(): Promise<Widen<ContentSeed['fasilitas']>> {
  const facilities = await getFacilities();
  if (facilities.length === 0) {
    warnSeedFallback('facilities', 'kosong atau tidak dapat dijangkau');
    return seed.fasilitas;
  }

  const cmsGroups = facilities.map((facility) => {
    const name = facility.name?.trim() || 'Fasilitas';
    const photo = getStrapiMediaUrl(facility.photo);
    return {
      slug: slugify(name),
      nama: name,
      item: facility.description ? plainParagraphs(facility.description) : [name],
      foto: photo ? [photo] : [],
    };
  });
  const cmsPhotoFiles = new Set(cmsGroups.flatMap((group) => group.foto.map(mediaFileName)));
  const seedPhotoGroups = seed.fasilitas.kelompok
    .map((group) => ({
      ...group,
      foto: group.foto.filter((file) => !cmsPhotoFiles.has(mediaFileName(file))),
    }))
    .filter((group) => group.foto.length > 0);

  return {
    ...seed.fasilitas,
    kelompok: [...cmsGroups, ...seedPhotoGroups],
  };
}

export async function getPimpinan(): Promise<Widen<ContentSeed['pimpinan']>> {
  const teachers = await getTeachers();
  const leader = teachers.find((teacher) => teacher.isLeader && !teacher.needsConfirmation);
  if (!leader) {
    warnSeedFallback('leader profile', 'tidak tersedia atau menunggu konfirmasi');
    return seed.pimpinan;
  }
  return {
    ...seed.pimpinan,
    nama: leader.name || seed.pimpinan.nama,
    jabatan: leader.role || seed.pimpinan.jabatan,
    foto: getStrapiMediaUrl(leader.photo) || seed.pimpinan.foto,
    profil_singkat: leader.bio ? richTextHtml(leader.bio) : seed.pimpinan.profil_singkat,
  };
}

export async function getPengajar(): Promise<Widen<ContentSeed['pengajar']>> {
  const teachers = (await getTeachers()).filter((teacher) => !teacher.needsConfirmation);
  if (teachers.length === 0) {
    warnSeedFallback('teachers', 'kosong atau menunggu konfirmasi');
    return seed.pengajar;
  }
  return {
    ...seed.pengajar,
    daftar: teachers.map((teacher, index) => ({
      urutan: teacher.sortOrder || index + 1,
      nama: teacher.name,
      slug: slugify(teacher.name),
      peran: teacher.role || 'Pengajar',
      foto: getStrapiMediaUrl(teacher.photo) || '',
      profil_singkat: teacher.bio ? richTextHtml(teacher.bio) : '',
    })),
  };
}

export function getStrukturOrganisasi(): Widen<ContentSeed['struktur_organisasi']> {
  return seed.struktur_organisasi;
}

export async function getProgram(): Promise<Program> {
  const [schedule, annualActivities, subjects, extracurriculars] = await Promise.all([
    getDailySchedule(),
    getAnnualActivities(),
    getSubjects(),
    getExtracurriculars(),
  ]);
  if (schedule.length === 0) warnSeedFallback('daily schedule', 'kosong atau tidak dapat dijangkau');
  if (annualActivities.length === 0) warnSeedFallback('annual activities', 'kosong atau tidak dapat dijangkau');
  if (subjects.length === 0) warnSeedFallback('subjects', 'kosong atau tidak dapat dijangkau');
  if (extracurriculars.length === 0) warnSeedFallback('extracurriculars', 'kosong atau tidak dapat dijangkau');

  const groupedSubjects = new Map<string, StrapiSubject[]>();
  for (const subject of subjects) {
    const records = groupedSubjects.get(subject.group) ?? [];
    records.push(subject);
    groupedSubjects.set(subject.group, records);
  }
  const subjectGroups = [
    ['diniyah', 'Pelajaran Diniyah'],
    ['umum', 'Pelajaran Umum'],
    ['bahasa', 'Pelajaran Bahasa'],
    ['tahfidz', 'Pelajaran Tahfidz'],
  ].flatMap(([key, label]): ProgramSubjectGroup[] => {
    const records = groupedSubjects.get(key) ?? [];
    return records.length > 0
      ? [{
          kelompok: label,
          mapel: records.map((subject) => ({
            nama: subject.name,
            tujuan: subject.goal || null,
            materi: subject.material ? richTextHtml(subject.material) : null,
          })),
        }]
      : [];
  });

  const mapAnnualActivity = (activity: AnnualActivity): ProgramActivityItem => ({
    nama: activity.name,
    keterangan: activity.description ? richTextHtml(activity.description) : null,
    foto: getStrapiMediaUrl(activity.photo),
  });
  const monthlyActivities = annualActivities
    .filter((activity) => activity.period === 'bulanan')
    .map(mapAnnualActivity);
  const yearlyActivities = annualActivities
    .filter((activity) => activity.period === 'tahunan')
    .map(mapAnnualActivity);
  const mapExtracurricular = (activity: StrapiExtracurricular): ProgramExtracurricularItem => ({
    nama: activity.name,
    foto: [activity.photo, ...(activity.gallery || [])]
      .map((photo) => getStrapiMediaUrl(photo))
      .filter((url): url is string => Boolean(url)),
    foto_dugaan: false,
  });

  const seedProgram = seed.program;
  return {
    gambaran: seedProgram.gambaran,
    harian: schedule.length > 0
      ? schedule.map(mapDailySchedule)
      : seedProgram.harian.map((item) => ({ jam: item.jam, kegiatan: item.kegiatan })),
    harian_foto: seedProgram.harian_foto,
    bulanan: monthlyActivities.length > 0
      ? monthlyActivities
      : seedProgram.bulanan.map((item) => ({
          nama: item.nama,
          keterangan: item.keterangan ? seedParagraphsHtml([item.keterangan]) : null,
          foto: null,
        })),
    tahunan: yearlyActivities.length > 0
      ? yearlyActivities
      : seedProgram.tahunan.map((item) => ({
          nama: item.nama,
          keterangan: item.keterangan ? seedParagraphsHtml([item.keterangan]) : null,
          foto: null,
        })),
    pelajaran: subjectGroups.length > 0
      ? subjectGroups
      : seedProgram.pelajaran.map((group) => ({
          kelompok: group.kelompok,
          mapel: group.mapel.map((subject) => ({
            nama: subject.nama,
            tujuan: subject.tujuan ?? null,
            materi: subject.materi ? seedParagraphsHtml([subject.materi]) : null,
          })),
        })),
    pelajaran_foto: seedProgram.pelajaran_foto,
    ekstrakurikuler: extracurriculars.length > 0
      ? extracurriculars.map(mapExtracurricular)
      : seedProgram.ekstrakurikuler.map((item) => ({
          nama: item.nama,
          foto: item.foto,
          foto_dugaan: 'foto_dugaan' in item ? Boolean(item.foto_dugaan) : false,
        })),
    ekstrakurikuler_catatan: seedProgram.ekstrakurikuler_catatan ?? null,
    dokumentasi_kegiatan: seedProgram.dokumentasi_kegiatan,
    unggulan: seedProgram.unggulan,
  };
}

export function getPengumuman() {
  return seed.pengumuman.map((item) => ({
    ...item,
    tanggal: dateFromRelativeDay(item.tanggal_relatif_hari),
  }));
}

export function getPengumumanBySlug(slug: string) {
  return getPengumuman().find((item) => item.slug === slug) ?? null;
}

export function getAgenda() {
  return seed.agenda.map((item) => ({
    ...item,
    tanggal: item.tanggal ?? dateFromRelativeDay(item.tanggal_relatif_hari),
  }));
}

export function getUpcomingAgenda(limit = 3) {
  const today = dateFromRelativeDay(0);
  return getAgenda()
    .filter((item) => item.tanggal >= today)
    .sort((left, right) => left.tanggal.localeCompare(right.tanggal))
    .slice(0, limit);
}

export function getAgendaBySlug(slug: string) {
  return getAgenda().find((item) => item.slug === slug) ?? null;
}

export function getArtikel() {
  return seed.artikel.map((item) => ({
    ...item,
    tanggal: dateFromRelativeDay(item.tanggal_relatif_hari),
  }));
}

export function getArtikelBySlug(slug: string) {
  return getArtikel().find((item) => item.slug === slug) ?? null;
}

export function getArtikelTerkait(article: ArticleSeed, limit = 3) {
  const articles = getArtikel().filter((item) => item.slug !== article.slug);
  const sameCategory = articles.filter((item) => item.kategori === article.kategori);
  return (sameCategory.length > 0 ? sameCategory : articles).slice(0, limit);
}

export async function getArticlesForPage(limit = 12, page = 1): Promise<ArticlePageItem[]> {
  const articles = await getArticles(limit, page);
  if (!articles?.length) {
    warnSeedFallback('articles', 'kosong atau tidak dapat dijangkau');
    return getArtikel().map(mapSeedArticle);
  }
  return articles.map(mapArticle);
}

export async function getArticleBySlugForPage(slug: string): Promise<ArticlePageItem | null> {
  const result = await getArticleBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('article detail', 'tidak ditemukan atau tidak dapat dijangkau');
    const seedArticle = getArtikelBySlug(slug);
    return seedArticle ? mapSeedArticle(seedArticle) : null;
  }
  return mapArticle(result.data);
}

export async function getRelatedArticlesForPage(article: ArticlePageItem, limit = 3): Promise<ArticlePageItem[]> {
  const articles = await getArticles(100);
  if (!articles?.length) {
    warnSeedFallback('related articles', 'kosong atau tidak dapat dijangkau');
    const seedArticle = seed.artikel.find((item) => item.slug === article.slug);
    return seedArticle ? getArtikelTerkait(seedArticle, limit).map(mapSeedArticle) : [];
  }
  const mapped = articles.map(mapArticle).filter((item) => item.slug !== article.slug);
  const sameCategory = mapped.filter((item) => item.kategori === article.kategori);
  return (sameCategory.length ? sameCategory : mapped).slice(0, limit);
}

export async function getAnnouncementsForPage(limit = 20, page = 1): Promise<AnnouncementPageItem[]> {
  const announcements = await getAnnouncements(limit, page);
  if (!announcements?.length) {
    warnSeedFallback('announcements', 'kosong atau tidak dapat dijangkau');
    return getPengumuman().map(mapSeedAnnouncement);
  }
  return announcements.map(mapAnnouncement);
}

export async function getAnnouncementBySlugForPage(slug: string): Promise<AnnouncementPageItem | null> {
  const result = await getAnnouncementBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('announcement detail', 'tidak ditemukan atau tidak dapat dijangkau');
    const seedAnnouncement = getPengumumanBySlug(slug);
    return seedAnnouncement ? mapSeedAnnouncement(seedAnnouncement) : null;
  }
  return mapAnnouncement(result.data);
}

export async function getEventsForPage(limit = 100): Promise<EventPageItem[]> {
  const events = await getEvents(limit);
  if (!events?.length) {
    warnSeedFallback('events', 'kosong atau tidak dapat dijangkau');
    return getAgenda().map(mapSeedEvent);
  }
  return events.map(mapEvent);
}

export async function getEventBySlugForPage(slug: string): Promise<EventPageItem | null> {
  const result = await getEventBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('event detail', 'tidak ditemukan atau tidak dapat dijangkau');
    const seedEvent = getAgendaBySlug(slug);
    return seedEvent ? mapSeedEvent(seedEvent) : null;
  }
  return mapEvent(result.data);
}

export async function getSantriBaru(): Promise<Widen<ContentSeed['santri_baru']>> {
  const info = await getNewStudentInfo();
  if (!info) {
    warnSeedFallback('new student information', 'tidak tersedia');
    return seed.santri_baru;
  }
  const requirements = info.requirements?.map((item) => item.text.trim()).filter(Boolean) || [];
  return {
    ...seed.santri_baru,
    tahun_ajaran: info.academicYear || seed.santri_baru.tahun_ajaran,
    buka: info.isOpen ?? seed.santri_baru.buka,
    judul: `Penerimaan Santri Baru Tahun Ajaran ${info.academicYear || seed.santri_baru.tahun_ajaran}`,
    sorotan: info.promo || seed.santri_baru.sorotan,
    syarat: requirements.length ? requirements.join('; ') : info.description || seed.santri_baru.syarat,
    jadwal: info.howToRegister || seed.santri_baru.jadwal,
    whatsapp: info.committeeWhatsapp || seed.santri_baru.whatsapp,
    foto: getStrapiMediaUrl(info.poster) || seed.santri_baru.foto,
  };
}

export async function getKontak(): Promise<Widen<ContentSeed['kontak']>> {
  const settings = await getSiteSettings();
  if (!settings) {
    warnSeedFallback('contact settings', 'tidak tersedia');
    return seed.kontak;
  }
  const whatsapp = settings.whatsappNumber || settings.committeeWhatsapp || seed.kontak.whatsapp;
  const phone = settings.phone || seed.kontak.telepon;
  const social = [
    { nama: 'facebook', label: 'Facebook', url: settings.facebook },
    { nama: 'instagram', label: 'Instagram', url: settings.instagram },
    { nama: 'tiktok', label: 'TikTok', url: settings.tiktok },
  ].filter((item): item is { nama: string; label: string; url: string } => typeof item.url === 'string');
  return {
    ...seed.kontak,
    whatsapp,
    whatsapp_tampil: whatsapp,
    telepon: phone,
    telepon_tampil: phone,
    alamat: settings.address || seed.kontak.alamat,
    kode_pos: settings.postalCode || seed.kontak.kode_pos,
    peta_query: settings.address || seed.kontak.peta_query,
    latitude: settings.latitude || seed.kontak.latitude,
    longitude: settings.longitude || seed.kontak.longitude,
    pesan_wa_umum: settings.whatsappMessage || seed.kontak.pesan_wa_umum,
    sosial: social.length ? social : seed.kontak.sosial,
  };
}

export async function getPengajarBySlug(slug: string): Promise<Teacher | null> {
  const teachers = await getPengajar();
  return teachers.daftar.find((teacher) => teacher.slug === slug) ?? null;
}

export async function getEkstrakurikulerBySlug(slug: string): Promise<ExtracurricularDetail | null> {
  const activities = await getExtracurriculars();
  const match = activities.find((activity) => slugify(activity.name) === slug);
  if (match) {
    const foto = [match.photo, ...(match.gallery || [])]
      .map((photo) => getStrapiMediaUrl(photo))
      .filter((url): url is string => Boolean(url));
    return {
      nama: match.name,
      slug: slugify(match.name),
      jadwal: match.schedule ? richTextHtml(match.schedule) : null,
      keterangan: match.description ? richTextHtml(match.description) : null,
      foto,
      foto_dugaan: false,
      contoh: false,
    };
  }
  const seedItem = seed.program.ekstrakurikuler.find((item) => slugify(item.nama) === slug);
  if (!seedItem) return null;
  return {
    nama: seedItem.nama,
    slug: slugify(seedItem.nama),
    jadwal: null,
    keterangan: null,
    foto: seedItem.foto,
    foto_dugaan: 'foto_dugaan' in seedItem ? Boolean(seedItem.foto_dugaan) : false,
    contoh: false,
  };
}

export async function getMataPelajaranBySlug(slug: string): Promise<{ group: string; subject: Subject } | null> {
  const program = await getProgram();
  for (const group of program.pelajaran) {
    for (const subject of group.mapel) {
      if (slugify(`${group.kelompok}-${subject.nama}`) === slug) return { group: group.kelompok, subject };
    }
  }
  return null;
}

/**
 * Album galeri dari CMS (koleksi "Galeri Foto"). Setiap album berisi cover dan
 * daftar foto; URL media sudah absolut/publik dan foto berisiko tinggi
 * disembunyikan oleh getStrapiMediaUrl.
 */
export async function getGaleriAlbums(): Promise<GalleryAlbum[]> {
  const galleries = await getGalleries();
  return galleries
    .map((gallery) => {
      const foto = (gallery.photos || [])
        .map((photo) => {
          const src = getStrapiMediaUrl(photo.photo);
          if (!src) return null;
          return { src, alt: photo.altText?.trim() || photo.caption?.trim() || gallery.title };
        })
        .filter((photo): photo is GalleryAlbumPhoto => Boolean(photo));
      return {
        judul: gallery.title,
        slug: gallery.slug,
        kategori: gallery.category,
        keterangan: gallery.description?.trim() || null,
        cover: getStrapiMediaUrl(gallery.cover) ?? foto[0]?.src ?? null,
        foto,
      };
    })
    .filter((album) => album.foto.length > 0 || album.cover);
}
