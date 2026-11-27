import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = path.resolve(frontendRoot, '..', 'docs', 'content-source', 'konten-seed.json');
const manifestPath = path.join(frontendRoot, 'src', 'data', 'media-manifest.json');
const seed = JSON.parse(await readFile(seedPath, 'utf8'));
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const errors = [];
const slugEntries = [
  ...(seed.pengumuman ?? []),
  ...(seed.agenda ?? []),
  ...(seed.artikel ?? []),
  ...(seed.pengajar?.daftar ?? []),
];

const seenSlugs = new Set();
for (const entry of slugEntries) {
  if (!entry.slug) continue;
  if (seenSlugs.has(entry.slug)) errors.push(`Slug duplikat: ${entry.slug}`);
  seenSlugs.add(entry.slug);
}

const availablePhotos = new Set(manifest.map((item) => item.file));
const referencedPhotos = new Set();
function collectPhotoReferences(value, key = '') {
  if (typeof value === 'string') {
    if (/\.(?:avif|gif|jpe?g|png|webp)$/i.test(value) && /foto|file|lampiran/i.test(key)) {
      referencedPhotos.add(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPhotoReferences(item, key);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [childKey, childValue] of Object.entries(value)) {
      collectPhotoReferences(childValue, childKey);
    }
  }
}
collectPhotoReferences(seed);

for (const fileName of referencedPhotos) {
  if (!availablePhotos.has(fileName)) errors.push(`Foto tidak ada di manifest: ${fileName}`);
}

const invalidDates = [];
function validateRelativeDates(value, pathParts = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateRelativeDates(item, [...pathParts, String(index)]));
    return;
  }
  if (!value || typeof value !== 'object') return;

  if (Object.hasOwn(value, 'tanggal_relatif_hari')) {
    const offset = value.tanggal_relatif_hari;
    if (!Number.isInteger(offset)) {
      invalidDates.push(`${[...pathParts, 'tanggal_relatif_hari'].join('.')}: nilai harus integer`);
    } else {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      if (Number.isNaN(date.getTime())) {
        invalidDates.push(`${[...pathParts, 'tanggal_relatif_hari'].join('.')}: gagal dihitung`);
      }
    }
  }

  for (const [childKey, childValue] of Object.entries(value)) {
    validateRelativeDates(childValue, [...pathParts, childKey]);
  }
}
validateRelativeDates(seed);
errors.push(...invalidDates);

if (errors.length > 0) {
  console.error(`Pemeriksaan konten gagal (${errors.length} masalah):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log('Pemeriksaan konten berhasil.');
  console.log(`Slug unik: ${seenSlugs.size}`);
  console.log(`Foto dirujuk: ${referencedPhotos.size}/${availablePhotos.size} tersedia di manifest`);
  console.log(`Tanggal relatif valid: ${slugEntries.filter((entry) => Number.isInteger(entry.tanggal_relatif_hari)).length}`);
}
