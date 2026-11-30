import seed from '../../../docs/content-source/konten-seed.json';
import { getStrapiMediaUrl } from '@/lib/media';
import {
  getAnnouncements,
  getAnnouncementBySlugResult,
  getArticles,
  getArticleBySlugResult,
  getEvents,
  getEventBySlugResult,
  type Announcement,
  type Article,
  type EventItem,
} from '@/lib/strapi';
import { plainText } from '@/lib/utils';

export type ContentSeed = typeof seed;
export type Site = ContentSeed['situs'];
export type Profile = ContentSeed['profil'];
export type FacilityGroup = ContentSeed['fasilitas']['kelompok'][number];
export type Teacher = ContentSeed['pengajar']['daftar'][number];
export type AgendaSeed = ContentSeed['agenda'][number];
export type AnnouncementSeed = ContentSeed['pengumuman'][number];
export type ArticleSeed = ContentSeed['artikel'][number];
export type Subject = ContentSeed['program']['pelajaran'][number]['mapel'][number];
export type Extracurricular = ContentSeed['program']['ekstrakurikuler'][number];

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

const contentSource = import.meta.env.PUBLIC_CONTENT_SOURCE || 'local';
if (contentSource !== 'local' && contentSource !== 'strapi') {
  throw new Error(`Sumber konten tidak didukung: ${contentSource}. Gunakan "local" atau "strapi".`);
}

const dateAtBuild = new Date();
const pad = (value: number) => String(value).padStart(2, '0');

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

function mapArticle(item: Article): ArticlePageItem {
  return {
    judul: item.title,
    slug: item.slug,
    kategori: item.category?.name || item.tags?.split(',').map((tag) => tag.trim()).find(Boolean) || 'Berita',
    ringkasan: item.description || '',
    isi: paragraphsFromRichText(item.content),
    tanggal: item.publishedAt || '',
    penulis: null,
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
    tanggal: item.date,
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
    tanggal: item.startDate,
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

export function getSitus(): Site {
  return seed.situs;
}

export function getProfil(): Profile {
  return seed.profil;
}

export function getFasilitas(): ContentSeed['fasilitas'] {
  return seed.fasilitas;
}

export function getPimpinan(): ContentSeed['pimpinan'] {
  return seed.pimpinan;
}

export function getPengajar(): ContentSeed['pengajar'] {
  return seed.pengajar;
}

export function getStrukturOrganisasi(): ContentSeed['struktur_organisasi'] {
  return seed.struktur_organisasi;
}

export function getProgram(): ContentSeed['program'] {
  return seed.program;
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
  return articles === null ? getArtikel() : articles.map(mapArticle);
}

export async function getArticleBySlugForPage(slug: string): Promise<ArticlePageItem | null> {
  const result = await getArticleBySlugResult(slug);
  if (!result.success) return getArtikelBySlug(slug);
  return result.data ? mapArticle(result.data) : null;
}

export async function getRelatedArticlesForPage(article: ArticlePageItem, limit = 3): Promise<ArticlePageItem[]> {
  const articles = await getArticles(100);
  if (articles === null) {
    const seedArticle = seed.artikel.find((item) => item.slug === article.slug);
    return seedArticle ? getArtikelTerkait(seedArticle, limit) : [];
  }
  const mapped = articles.map(mapArticle).filter((item) => item.slug !== article.slug);
  const sameCategory = mapped.filter((item) => item.kategori === article.kategori);
  return (sameCategory.length ? sameCategory : mapped).slice(0, limit);
}

export async function getAnnouncementsForPage(limit = 20, page = 1): Promise<AnnouncementPageItem[]> {
  const announcements = await getAnnouncements(limit, page);
  return announcements === null ? getPengumuman() : announcements.map(mapAnnouncement);
}

export async function getAnnouncementBySlugForPage(slug: string): Promise<AnnouncementPageItem | null> {
  const result = await getAnnouncementBySlugResult(slug);
  if (!result.success) return getPengumumanBySlug(slug);
  return result.data ? mapAnnouncement(result.data) : null;
}

export async function getEventsForPage(limit = 100): Promise<EventPageItem[]> {
  const events = await getEvents(limit);
  return events === null
    ? getAgenda().map((event) => ({ ...event, deskripsi: event.deskripsi || null, foto: event.foto || null }))
    : events.map(mapEvent);
}

export async function getEventBySlugForPage(slug: string): Promise<EventPageItem | null> {
  const result = await getEventBySlugResult(slug);
  if (!result.success) {
    const seedEvent = getAgendaBySlug(slug);
    return seedEvent ? { ...seedEvent, deskripsi: seedEvent.deskripsi || null, foto: seedEvent.foto || null } : null;
  }
  return result.data ? mapEvent(result.data) : null;
}

export function getSantriBaru(): ContentSeed['santri_baru'] {
  return seed.santri_baru;
}

export function getKontak(): ContentSeed['kontak'] {
  return seed.kontak;
}

export function getPengajarBySlug(slug: string): Teacher | null {
  return seed.pengajar.daftar.find((teacher) => teacher.slug === slug) ?? null;
}

export function getEkstrakurikulerBySlug(slug: string): Extracurricular | null {
  return seed.program.ekstrakurikuler.find((item) => slugify(item.nama) === slug) ?? null;
}

export function getMataPelajaranBySlug(slug: string): { group: string; subject: Subject } | null {
  for (const group of seed.program.pelajaran) {
    for (const subject of group.mapel) {
      if (slugify(`${group.kelompok}-${subject.nama}`) === slug) return { group: group.kelompok, subject };
    }
  }
  return null;
}
