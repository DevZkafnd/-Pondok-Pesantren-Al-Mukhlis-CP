import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pagesDir = fileURLToPath(new URL('../src/pages/', import.meta.url));
const seedFile = fileURLToPath(new URL('../../docs/content-source/konten-seed.json', import.meta.url));
const seed = JSON.parse(await readFile(seedFile, 'utf8'));

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(fullPath));
    else if (/\.(astro|ts)$/.test(entry.name)) files.push(fullPath);
  }
  return files;
}

function routeForFile(file) {
  let route = path.relative(pagesDir, file).replace(/\\/g, '/').replace(/\.(astro|ts)$/, '');
  if (route === 'index') route = '';
  else route = route.replace(/\/index$/, '');
  const pattern = route
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (segment.startsWith('[...') && segment.endsWith(']')) return '.+';
      if (segment.startsWith('[') && segment.endsWith(']')) return '[^/]+';
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return {
    file,
    path: `/${route}`.replace(/\/+/g, '/') || '/',
    expression: new RegExp(`^/${pattern}/?$`),
  };
}

const files = await collectFiles(pagesDir);
const routes = files.map(routeForFile);
const sourceByFile = new Map(await Promise.all(files.map(async (file) => [
  file,
  await readFile(file, 'utf8'),
])));
const idsByFile = new Map(files.map((file) => [
  file,
  new Set([...sourceByFile.get(file).matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1])),
]));

function findRoute(routePath) {
  return routes.find((route) => route.expression.test(routePath));
}

const requiredPaths = [
  '/',
  '/profil',
  '/profil/tentang',
  '/profil/fasilitas',
  '/profil/pengajar/ust-tantan-mustaniruddin-s-pd-i',
  '/program',
  '/program/kegiatan',
  '/program/pelajaran',
  '/program/pelajaran/pelajaran-diniyah-al-qur-an-dan-tajwid',
  '/program/ekstrakurikuler',
  '/program/ekstrakurikuler/panahan',
  '/berita',
  '/berita/contoh-mengenal-panca-jiwa',
  '/agenda/contoh-pengajian-kitab-bulanan',
  '/pengumuman/penerimaan-santri-baru-2027-2028',
  '/kontak',
  '/pendaftaran',
];

function slugify(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const dataPaths = [
  ...seed.artikel.map((item) => `/berita/${item.slug}`),
  ...seed.agenda.map((item) => `/agenda/${item.slug}`),
  ...seed.pengumuman.map((item) => `/pengumuman/${item.slug}`),
  ...seed.pengajar.daftar.map((item) => `/profil/pengajar/${item.slug}`),
  ...seed.program.pelajaran.flatMap((group) =>
    group.mapel.map((subject) => `/program/pelajaran/${slugify(`${group.kelompok}-${subject.nama}`)}`),
  ),
  ...seed.program.ekstrakurikuler.map((item) => `/program/ekstrakurikuler/${slugify(item.nama)}`),
];

const errors = [];
for (const routePath of [...requiredPaths, ...dataPaths]) {
  if (!findRoute(routePath)) errors.push(`Rute tidak ditemukan: ${routePath}`);
}

let checkedLinks = 0;
for (const [file, source] of sourceByFile) {
  for (const match of source.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/g)) {
    const href = match[2];
    if (!href.startsWith('/') && !href.startsWith('#')) continue;
    const parsed = new URL(href, 'http://localhost');
    const target = findRoute(parsed.pathname);
    checkedLinks += 1;
    if (!target) {
      errors.push(`${path.relative(pagesDir, file)}: tautan internal tidak punya rute: ${href}`);
      continue;
    }
    if (parsed.hash) {
      const id = decodeURIComponent(parsed.hash.slice(1));
      if (!idsByFile.get(target.file)?.has(id)) {
        errors.push(`${path.relative(pagesDir, file)}: anchor tidak ditemukan: ${href}`);
      }
    }
  }
}

if (errors.length) {
  console.error(`Pemeriksaan tautan gagal (${errors.length} masalah):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Pemeriksaan tautan berhasil: ${routes.length} file rute, ${dataPaths.length} rute data, ${checkedLinks} tautan literal.`);
}
