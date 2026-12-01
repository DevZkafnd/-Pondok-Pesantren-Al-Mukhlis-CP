import seed from '../../../docs/content-source/konten-seed.json';
import { getStrapiMediaUrl } from '@/lib/media';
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
import { plainText } from '@/lib/utils';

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
export type Extracurricular = Widen<ContentSeed['program']['ekstrakurikuler'][number]>;

export interface ArticlePageItem {
  judul: string;
  slug: string;
  kategori: string;
  ringkasan: string;
  isi: string[];
  tanggal: string;
  penulis: string | null;
  foto: string | null;
  contoh: boolean;
}

export interface AnnouncementPageItem {
  judul: string;
  slug: string;
  ringkasan: string;
  isi: string[];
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
  waktu: string | null;
  tempat: string | null;
  deskripsi: string | null;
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

function paragraphsFromRichText(value?: string | null): string[] {
  if (!value) return [];
  return value
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .split(/\n+/)
    .map((paragraph) => plainText(paragraph))
    .filter(Boolean);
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
    isi: paragraphsFromRichText(item.content),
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
    isi: paragraphsFromRichText(item.body),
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
    waktu: item.time || null,
    tempat: item.location || null,
    deskripsi: item.description || null,
    foto: getStrapiMediaUrl(item.cover),
    contoh: false,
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

  const history = paragraphsFromRichText(profile?.history);
  const missionValues = missions.map((mission) => mission.text.trim()).filter(Boolean);
  const profileValues = paragraphsFromRichText(profile?.values);
  return {
    ...seed.profil,
    sambutan: profile?.greeting || seed.profil.sambutan,
    sejarah: history.length > 0 ? history : seed.profil.sejarah,
    sejarah_ringkas: history[0] || seed.profil.sejarah_ringkas,
    visi: profile?.vision || seed.profil.visi,
    misi_poin: missionValues.length > 0 ? missionValues : seed.profil.misi_poin,
    nilai_utama: profileValues.length > 0
      ? profileValues.map((value, index) => ({
          judul: seed.profil.nilai_utama[index]?.judul || `Nilai ${index + 1}`,
          keterangan: value,
        }))
      : seed.profil.nilai_utama,
  };
}

export async function getFasilitas(): Promise<Widen<ContentSeed['fasilitas']>> {
  const facilities = await getFacilities();
  if (facilities.length === 0) {
    warnSeedFallback('facilities', 'kosong atau tidak dapat dijangkau');
    return seed.fasilitas;
  }

  const cmsGroups = facilities
    .filter((facility) => facility.name?.trim())
    .map((facility) => {
      const photo = getStrapiMediaUrl(facility.photo);
      return {
        slug: slugify(facility.name),
        nama: facility.name,
        item: facility.description ? paragraphsFromRichText(facility.description) : [facility.name],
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
    profil_singkat: leader.bio || seed.pimpinan.profil_singkat,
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
      profil_singkat: teacher.bio || '',
    })),
  };
}

export function getStrukturOrganisasi(): Widen<ContentSeed['struktur_organisasi']> {
  return seed.struktur_organisasi;
}

export async function getProgram(): Promise<Widen<ContentSeed['program']>> {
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
  ].flatMap(([key, label]) => {
    const records = groupedSubjects.get(key) ?? [];
    return records.length > 0
      ? [{
          kelompok: label,
          mapel: records.map((subject) => ({
            nama: subject.name,
            tujuan: subject.goal || null,
            materi: subject.material || null,
          })),
        }]
      : [];
  });

  const mapAnnualActivity = (activity: AnnualActivity) => ({
    nama: activity.name,
    keterangan: activity.description || null,
  });
  const monthlyActivities = annualActivities
    .filter((activity) => activity.period === 'bulanan')
    .map(mapAnnualActivity);
  const yearlyActivities = annualActivities
    .filter((activity) => activity.period === 'tahunan')
    .map(mapAnnualActivity);
  const mapExtracurricular = (activity: StrapiExtracurricular) => ({
    nama: activity.name,
    foto: [activity.photo, ...(activity.gallery || [])]
      .map((photo) => getStrapiMediaUrl(photo))
      .filter((url): url is string => Boolean(url)),
    foto_dugaan: false,
  });

  return {
    ...seed.program,
    harian: schedule.length > 0 ? schedule.map(mapDailySchedule) : seed.program.harian,
    bulanan: monthlyActivities.length > 0 ? monthlyActivities : seed.program.bulanan,
    tahunan: yearlyActivities.length > 0 ? yearlyActivities : seed.program.tahunan,
    pelajaran: subjectGroups.length > 0 ? subjectGroups : seed.program.pelajaran,
    ekstrakurikuler: extracurriculars.length > 0
      ? extracurriculars.map(mapExtracurricular)
      : seed.program.ekstrakurikuler,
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
    return getArtikel();
  }
  return articles.map(mapArticle);
}

export async function getArticleBySlugForPage(slug: string): Promise<ArticlePageItem | null> {
  const result = await getArticleBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('article detail', 'tidak ditemukan atau tidak dapat dijangkau');
    return getArtikelBySlug(slug);
  }
  return mapArticle(result.data);
}

export async function getRelatedArticlesForPage(article: ArticlePageItem, limit = 3): Promise<ArticlePageItem[]> {
  const articles = await getArticles(100);
  if (!articles?.length) {
    warnSeedFallback('related articles', 'kosong atau tidak dapat dijangkau');
    const seedArticle = seed.artikel.find((item) => item.slug === article.slug);
    return seedArticle ? getArtikelTerkait(seedArticle, limit) : [];
  }
  const mapped = articles.map(mapArticle).filter((item) => item.slug !== article.slug);
  const sameCategory = mapped.filter((item) => item.kategori === article.kategori);
  return (sameCategory.length ? sameCategory : mapped).slice(0, limit);
}

export async function getAnnouncementsForPage(limit = 20, page = 1): Promise<AnnouncementPageItem[]> {
  const announcements = await getAnnouncements(limit, page);
  if (!announcements?.length) {
    warnSeedFallback('announcements', 'kosong atau tidak dapat dijangkau');
    return getPengumuman();
  }
  return announcements.map(mapAnnouncement);
}

export async function getAnnouncementBySlugForPage(slug: string): Promise<AnnouncementPageItem | null> {
  const result = await getAnnouncementBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('announcement detail', 'tidak ditemukan atau tidak dapat dijangkau');
    return getPengumumanBySlug(slug);
  }
  return mapAnnouncement(result.data);
}

export async function getEventsForPage(limit = 100): Promise<EventPageItem[]> {
  const events = await getEvents(limit);
  if (!events?.length) {
    warnSeedFallback('events', 'kosong atau tidak dapat dijangkau');
    return getAgenda().map((event) => ({ ...event, deskripsi: event.deskripsi || null, foto: event.foto || null }));
  }
  return events.map(mapEvent);
}

export async function getEventBySlugForPage(slug: string): Promise<EventPageItem | null> {
  const result = await getEventBySlugResult(slug);
  if (!result.success || !result.data) {
    warnSeedFallback('event detail', 'tidak ditemukan atau tidak dapat dijangkau');
    const seedEvent = getAgendaBySlug(slug);
    return seedEvent ? { ...seedEvent, deskripsi: seedEvent.deskripsi || null, foto: seedEvent.foto || null } : null;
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

export async function getEkstrakurikulerBySlug(slug: string): Promise<Extracurricular | null> {
  const program = await getProgram();
  return program.ekstrakurikuler.find((item) => slugify(item.nama) === slug) ?? null;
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
