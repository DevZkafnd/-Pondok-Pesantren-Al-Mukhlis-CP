/**
 * Strapi CMS Client
 *
 * Pengambilan data dari Strapi REST API (hanya konten berstatus "published",
 * karena public role hanya diberi izin find/findOne).
 */

const STRAPI_URL = import.meta.env.PUBLIC_STRAPI_URL || 'http://localhost:1337';

/**
 * Cache singkat di sisi server (in-memory, per proses) untuk GET yang identik.
 * Tujuannya: perpindahan antar halaman tidak perlu memanggil Strapi berulang kali
 * dalam rentang waktu singkat, sehingga navigasi terasa lebih cepat.
 *
 * Agar konten yang di-publish di CMS langsung tampil, cache ini dibersihkan
 * secara instan lewat endpoint POST /api/revalidate (dipanggil Strapi setiap
 * ada perubahan konten). TTL di bawah hanyalah jaring pengaman.
 */
const CACHE_TTL_MS = Number(process.env.STRAPI_CACHE_TTL_MS || 20_000);
const responseCache = new Map<string, { expires: number; payload: unknown }>();

/**
 * Kosongkan cache respons. Dipakai oleh /api/revalidate supaya perubahan di
 * CMS terlihat di frontend tanpa menunggu TTL.
 */
export function clearStrapiCache(): void {
  responseCache.clear();
}

type QueryValue = string | number | boolean | undefined;

export interface StrapiMedia {
  id: number;
  url: string;
  formats?: {
    small?: Pick<StrapiMedia, 'url' | 'width' | 'height'> | null;
  } | null;
  name?: string;
  alternativeText?: string | null;
  caption?: string | null;
  mime?: string;
  width?: number;
  height?: number;
}

export interface StrapiList<T> {
  data: T[];
  meta?: { pagination?: { page: number; pageSize: number; pageCount: number; total: number } };
}

export interface StrapiSingle<T> {
  data: T | null;
}

export type StrapiLookup<T> = { success: true; data: T | null } | { success: false; data: null };

/**
 * Request dasar ke Strapi.
 */
export async function strapiGet<T>(endpoint: string, query: Record<string, QueryValue> = {}): Promise<T | null> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  const url = `${STRAPI_URL}/api${endpoint}${qs ? `?${qs}` : ''}`;

  const cached = responseCache.get(url);
  if (cached && cached.expires > Date.now()) {
    return cached.payload as T;
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      // Kegagalan TIDAK di-cache: request berikutnya langsung mencoba lagi,
      // sehingga konten yang baru di-publish tidak "tertahan" jadi 404/seed.
      console.warn(`[strapi] ${endpoint} -> HTTP ${response.status}; konten seed dipakai bila tersedia.`);
      return null;
    }
    const payload = (await response.json()) as T;
    responseCache.set(url, { expires: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[strapi] ${endpoint} gagal: ${message}; konten seed dipakai bila tersedia.`);
    return null;
  }
}

/**
 * Ambil versi DRAFT sebuah entry lewat endpoint pratinjau CMS.
 * Dipakai oleh halaman /pratinjau (tombol "Pratinjau" di CMS).
 * `secret` diteruskan dari URL pratinjau yang dibuat oleh Strapi.
 */
export async function getPreviewDocument(uid: string, documentId: string, secret: string): Promise<unknown> {
  const url = `${STRAPI_URL}/api/preview/${uid}/${documentId}?secret=${encodeURIComponent(secret)}`;
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      console.error(`[preview] ${uid}/${documentId} -> HTTP ${response.status}`);
      return null;
    }
    const json = (await response.json()) as { data?: unknown };
    return json?.data ?? null;
  } catch (error) {
    console.error(`[preview] ${uid}/${documentId} gagal: ${(error as Error).message}`);
    return null;
  }
}

async function listResult<T>(endpoint: string, query: Record<string, QueryValue> = {}): Promise<T[] | null> {
  const result = await strapiGet<StrapiList<T>>(endpoint, query);
  if (!result || !Array.isArray(result.data)) return null;
  return result.data;
}

async function list<T>(endpoint: string, query: Record<string, QueryValue> = {}): Promise<T[]> {
  return (await listResult<T>(endpoint, query)) ?? [];
}

async function single<T>(endpoint: string, query: Record<string, QueryValue> = {}): Promise<T | null> {
  const result = await strapiGet<StrapiSingle<T>>(endpoint, query);
  return result?.data ?? null;
}

async function lookup<T>(endpoint: string, query: Record<string, QueryValue>): Promise<StrapiLookup<T>> {
  const rows = await listResult<T>(endpoint, query);
  return rows === null
    ? { success: false, data: null }
    : { success: true, data: rows[0] ?? null };
}

/* ------------------------------------------------------------------ */
/* Tipe data                                                           */
/* ------------------------------------------------------------------ */

export interface Announcement {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  date?: string | null;
  isHighlight?: boolean;
  highlightImage?: StrapiMedia | null;
  attachments?: StrapiMedia[] | null;
}

export interface EventItem {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  startDate?: string | null;
  endDate?: string | null;
  time?: string | null;
  location?: string | null;
  description?: string | null;
  cover?: StrapiMedia | null;
}

export interface Article {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  description?: string | null;
  content?: string | null;
  tags?: string | null;
  cover?: StrapiMedia | null;
  category?: { id: number; name: string; slug: string } | null;
  publishedAt?: string | null;
  author?: { name?: string | null } | string | null;
}

export interface GalleryPhoto {
  id: number;
  caption?: string | null;
  altText?: string | null;
  objectKey?: string | null;
  photo?: StrapiMedia | null;
}

export interface Gallery {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  category: 'fasilitas' | 'kegiatan' | 'lainnya';
  description?: string | null;
  cover?: StrapiMedia | null;
  photos?: GalleryPhoto[] | null;
}

export interface PesantrenProfile {
  id: number;
  documentId: string;
  name: string;
  slogan?: string | null;
  greeting?: string | null;
  address?: string | null;
  postalCode?: string | null;
  nspp?: string | null;
  nsmMts?: string | null;
  nsmMa?: string | null;
  foundedYear?: string | null;
  landStatus?: string | null;
  landArea?: string | null;
  history?: string | null;
  vision?: string | null;
  values?: string | null;
  heroImage?: StrapiMedia | null;
  logo?: StrapiMedia | null;
}

export interface Mission { id: number; documentId: string; text: string; sortOrder: number }
export interface Teacher {
  id: number; documentId: string; name: string; role?: string | null;
  isLeader?: boolean; bio?: string | null; photo?: StrapiMedia | null;
  needsConfirmation?: boolean; sortOrder: number;
}
export interface DailySchedule { id: number; documentId: string; startTime: string; endTime?: string | null; activity: string; sortOrder: number }
export interface AnnualActivity { id: number; documentId: string; name: string; period: 'bulanan' | 'tahunan'; description?: string | null; photo?: StrapiMedia | null; sortOrder: number }
export interface Subject { id: number; documentId: string; name: string; group: 'diniyah' | 'umum' | 'bahasa' | 'tahfidz'; goal?: string | null; material?: string | null; sortOrder: number }
export interface Extracurricular { id: number; documentId: string; name: string; schedule?: string | null; description?: string | null; photo?: StrapiMedia | null; gallery?: StrapiMedia[] | null; sortOrder: number }
export interface Facility { id: number; documentId: string; name: string; description?: string | null; photo?: StrapiMedia | null; sortOrder: number }
export interface ListItem { id: number; text: string; sortOrder: number }
export interface NewStudentInfo {
  id: number; documentId: string; academicYear: string; isOpen?: boolean;
  promo?: string | null; description?: string | null; requirements?: ListItem[] | null;
  howToRegister?: string | null; committeeName?: string | null;
  committeeWhatsapp?: string | null; poster?: StrapiMedia | null;
}
export interface SiteSettings {
  id: number; documentId: string; siteName?: string | null; tagline?: string | null;
  whatsappNumber?: string | null; whatsappMessage?: string | null;
  committeeWhatsapp?: string | null; address?: string | null; postalCode?: string | null;
  phone?: string | null; email?: string | null; latitude?: string | null; longitude?: string | null;
  mapEmbedUrl?: string | null; facebook?: string | null; instagram?: string | null;
  tiktok?: string | null; logo?: StrapiMedia | null; footerNote?: string | null;
}

/* ------------------------------------------------------------------ */
/* Pengumuman                                                          */
/* ------------------------------------------------------------------ */

const ANNOUNCEMENT_POPULATE: Record<string, QueryValue> = {
  'populate[highlightImage]': 'true',
  'populate[attachments]': 'true',
};

export function getHighlights(limit = 5): Promise<Announcement[]> {
  return list<Announcement>('/announcements', {
    ...ANNOUNCEMENT_POPULATE,
    'filters[isHighlight][$eq]': 'true',
    'sort[0]': 'date:desc',
    'pagination[pageSize]': limit,
  });
}

export function getAnnouncements(limit = 20, page = 1): Promise<Announcement[] | null> {
  return listResult<Announcement>('/announcements', {
    ...ANNOUNCEMENT_POPULATE,
    'sort[0]': 'date:desc',
    'pagination[pageSize]': limit,
    'pagination[page]': page,
  });
}

export function getAnnouncementBySlug(slug: string): Promise<Announcement | null> {
  return getAnnouncementBySlugResult(slug).then((result) => result.data);
}

export function getAnnouncementBySlugResult(slug: string): Promise<StrapiLookup<Announcement>> {
  return lookup<Announcement>('/announcements', {
    ...ANNOUNCEMENT_POPULATE,
    'filters[slug][$eq]': slug,
    'pagination[pageSize]': 1,
  });
}

/* ------------------------------------------------------------------ */
/* Agenda                                                              */
/* ------------------------------------------------------------------ */

const EVENT_POPULATE: Record<string, QueryValue> = { 'populate[cover]': 'true' };

export function getUpcomingEvents(limit = 3): Promise<EventItem[]> {
  const today = new Date().toISOString().slice(0, 10);
  return list<EventItem>('/events', {
    ...EVENT_POPULATE,
    'filters[startDate][$gte]': today,
    'sort[0]': 'startDate:asc',
    'pagination[pageSize]': limit,
  });
}

export function getEvents(limit = 100): Promise<EventItem[] | null> {
  return listResult<EventItem>('/events', {
    ...EVENT_POPULATE,
    'sort[0]': 'startDate:asc',
    'pagination[pageSize]': limit,
  });
}

export function getEventBySlug(slug: string): Promise<EventItem | null> {
  return getEventBySlugResult(slug).then((result) => result.data);
}

export function getEventBySlugResult(slug: string): Promise<StrapiLookup<EventItem>> {
  return lookup<EventItem>('/events', {
    ...EVENT_POPULATE,
    'filters[slug][$eq]': slug,
    'pagination[pageSize]': 1,
  });
}

/* ------------------------------------------------------------------ */
/* Artikel / Berita                                                    */
/* ------------------------------------------------------------------ */

const ARTICLE_POPULATE: Record<string, QueryValue> = {
  'populate[cover]': 'true',
  'populate[category]': 'true',
};

export function getArticles(limit = 12, page = 1): Promise<Article[] | null> {
  return listResult<Article>('/articles', {
    ...ARTICLE_POPULATE,
    'sort[0]': 'publishedAt:desc',
    'pagination[pageSize]': limit,
    'pagination[page]': page,
  });
}

export function getArticleBySlug(slug: string): Promise<Article | null> {
  return getArticleBySlugResult(slug).then((result) => result.data);
}

export function getArticleBySlugResult(slug: string): Promise<StrapiLookup<Article>> {
  return lookup<Article>('/articles', {
    ...ARTICLE_POPULATE,
    'filters[slug][$eq]': slug,
    'pagination[pageSize]': 1,
  });
}

export function getRelatedArticles(tags: string | null | undefined, excludeSlug: string, limit = 3): Promise<Article[]> {
  const query: Record<string, QueryValue> = {
    ...ARTICLE_POPULATE,
    'filters[slug][$ne]': excludeSlug,
    'pagination[pageSize]': limit,
  };
  const firstTag = (tags ?? '').split(',').map((t) => t.trim()).filter(Boolean)[0];
  if (firstTag) {
    query['filters[$or][0][tags][$containsi]'] = firstTag;
    query['filters[$or][1][category][name][$containsi]'] = firstTag;
  }
  return list<Article>('/articles', query);
}

/* ------------------------------------------------------------------ */
/* Galeri                                                             */
/* ------------------------------------------------------------------ */

export function getGalleries(category?: 'fasilitas' | 'kegiatan' | 'lainnya'): Promise<Gallery[]> {
  const query: Record<string, QueryValue> = {
    'populate[cover]': 'true',
    'populate[photos][populate][photo]': 'true',
    'sort[0]': 'sortOrder:asc',
    'pagination[pageSize]': 50,
  };
  if (category) query['filters[category][$eq]'] = category;
  return list<Gallery>('/galleries', query);
}

/* ------------------------------------------------------------------ */
/* Konten Profil / Program / Kontak                                    */
/* ------------------------------------------------------------------ */

export function getProfile(): Promise<PesantrenProfile | null> {
  return single<PesantrenProfile>('/pesantren-profile', {
    'populate[heroImage]': 'true',
    'populate[logo]': 'true',
  });
}

export function getMissions(): Promise<Mission[]> {
  return list<Mission>('/missions', { 'sort[0]': 'sortOrder:asc', 'pagination[pageSize]': 50 });
}

export function getTeachers(): Promise<Teacher[]> {
  return list<Teacher>('/teachers', {
    'populate[photo]': 'true',
    'sort[0]': 'sortOrder:asc',
    'pagination[pageSize]': 100,
  });
}

export function getDailySchedule(): Promise<DailySchedule[]> {
  return list<DailySchedule>('/daily-schedules', { 'sort[0]': 'sortOrder:asc', 'pagination[pageSize]': 100 });
}

export function getAnnualActivities(period?: 'bulanan' | 'tahunan'): Promise<AnnualActivity[]> {
  const query: Record<string, QueryValue> = {
    'populate[photo]': 'true',
    'sort[0]': 'sortOrder:asc',
    'pagination[pageSize]': 100,
  };
  if (period) query['filters[period][$eq]'] = period;
  return list<AnnualActivity>('/annual-activities', query);
}

export function getSubjects(): Promise<Subject[]> {
  return list<Subject>('/subjects', { 'sort[0]': 'sortOrder:asc', 'pagination[pageSize]': 100 });
}

export function getExtracurriculars(): Promise<Extracurricular[]> {
  return list<Extracurricular>('/extracurriculars', {
    'populate[photo]': 'true',
    'populate[gallery]': 'true',
    'sort[0]': 'sortOrder:asc',
    'pagination[pageSize]': 100,
  });
}

export function getFacilities(): Promise<Facility[]> {
  return list<Facility>('/facilities', {
    'populate[photo]': 'true',
    'sort[0]': 'sortOrder:asc',
    'pagination[pageSize]': 100,
  });
}

export function getNewStudentInfo(): Promise<NewStudentInfo | null> {
  return single<NewStudentInfo>('/new-student-info', {
    'populate[poster]': 'true',
    'populate[requirements]': 'true',
  });
}

export function getSiteSettings(): Promise<SiteSettings | null> {
  return single<SiteSettings>('/site-setting', {
    'populate[logo]': 'true',
  });
}
