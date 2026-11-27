import seed from '../../../docs/content-source/konten-seed.json';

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

const contentSource = import.meta.env.PUBLIC_CONTENT_SOURCE || 'local';
if (contentSource === 'strapi') {
  throw new Error('Adapter Strapi belum tersedia; gunakan PUBLIC_CONTENT_SOURCE=local.');
}
if (contentSource !== 'local') {
  throw new Error(`Sumber konten tidak didukung: ${contentSource}. Gunakan "local".`);
}

const dateAtBuild = new Date();
const pad = (value: number) => String(value).padStart(2, '0');

function dateFromRelativeDay(offset: number): string {
  const date = new Date(Date.UTC(dateAtBuild.getUTCFullYear(), dateAtBuild.getUTCMonth(), dateAtBuild.getUTCDate()));
  date.setUTCDate(date.getUTCDate() + offset);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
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
