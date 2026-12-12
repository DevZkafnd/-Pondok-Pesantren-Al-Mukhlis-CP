/**
 * Perlindungan jangka panjang: pastikan SETIAP field media/rich-text/dynamiczone
 * yang didefinisikan di CMS punya pemetaan di frontend. Skrip ini membaca skema
 * Strapi lalu memeriksa bahwa nama field tersebut benar-benar dirujuk di kode
 * frontend (src/lib, src/pages, src/components). Bila ada field media/rich-text
 * baru yang belum dipetakan, skrip GAGAL agar tidak terjadi "data hilang diam-diam".
 *
 * Tanpa dependensi baru.
 *
 * Pemakaian:
 *   node ./scripts/check-cms-field-coverage.mjs
 */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(frontendRoot, '..');
const cmsSrc = path.join(repoRoot, 'cms', 'src');
const frontendSrc = path.join(frontendRoot, 'src');

/**
 * Field yang memang tidak dipetakan dengan sengaja (mis. SEO/dynamic zone
 * generik yang tidak dipakai halaman manapun). Wajib disertai alasan.
 */
const INTENTIONALLY_UNMAPPED = new Map([
  ['about.blocks', 'Dynamic zone About bawaan template, tidak dipakai di halaman.'],
  ['global.favicon', 'Favicon dilayani dari manifest media lokal, bukan CMS.'],
  ['site-setting.favicon', 'Favicon dilayani dari manifest media lokal, bukan CMS.'],
  ['site-setting.logo', 'Logo dilayani dari manifest media lokal (getLogoUrl), bukan CMS.'],
  ['author.avatar', 'Avatar penulis tidak ditampilkan (hanya nama).'],
  ['shared.slider.files', 'Komponen slider hanya dipakai di dynamic zone About yang tidak dipakai.'],
  ['shared.media.file', 'Komponen media hanya dipakai di dynamic zone About yang tidak dipakai.'],
  ['shared.quote', 'Komponen kutipan hanya dipakai di dynamic zone About yang tidak dipakai.'],
  ['shared.seo.shareImage', 'Gambar SEO memakai og-image statis di manifest.'],
]);

const SOURCE_EXTENSIONS = /\.(astro|ts|tsx|js|jsx|mjs)$/;

async function collectFiles(directory, extensionRegex) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectFiles(fullPath, extensionRegex)));
    else if (extensionRegex.test(entry.name)) files.push(fullPath);
  }
  return files;
}

/** Kumpulkan semua field media/richtext/dynamiczone dari skema CMS. */
async function collectCmsFields() {
  const schemaFiles = await collectFiles(cmsSrc, /\.json$/);
  const fields = [];
  for (const file of schemaFiles) {
    let schema;
    try {
      schema = JSON.parse(await readFile(file, 'utf8'));
    } catch {
      continue;
    }
    const attributes = schema?.attributes;
    if (!attributes || typeof attributes !== 'object') continue;

    const relative = path.relative(cmsSrc, file).replace(/\\/g, '/');
    const isComponent = relative.startsWith('components/');
    const entity = isComponent
      ? relative.replace(/^components\//, '').replace(/\.json$/, '').replace(/\//g, '.')
      : schema?.info?.singularName || relative;

    for (const [name, definition] of Object.entries(attributes)) {
      const type = definition?.type;
      if (type === 'media' || type === 'richtext' || type === 'dynamiczone') {
        fields.push({ entity, name, type, pointer: `${entity}.${name}` });
      }
    }

    // Komponen yang dipakai sebagai `component`/`repeatable` juga diperiksa
    // lewat skema komponennya masing-masing, jadi tidak perlu rekursi di sini.
  }
  return fields;
}

async function main() {
  const [files, cmsFields] = await Promise.all([
    collectFiles(frontendSrc, SOURCE_EXTENSIONS),
    collectCmsFields(),
  ]);

  const sources = await Promise.all(files.map(async (file) => ({ file, text: await readFile(file, 'utf8') })));
  // Hindari false-positive dari manifest data.
  const codeSources = sources.filter(({ file }) => !/data[\\/]media-manifest\.json$/.test(file));

  const unmatched = [];
  for (const field of cmsFields) {
    if (INTENTIONALLY_UNMAPPED.has(field.pointer)) continue;
    const word = new RegExp(`\\b${field.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    const referenced = codeSources.some(({ text }) => word.test(text));
    if (!referenced) unmatched.push(field);
  }

  if (unmatched.length > 0) {
    console.error(`Pemeriksaan cakupan field CMS GAGAL (${unmatched.length} field tanpa pemetaan):`);
    for (const field of unmatched) {
      console.error(`- ${field.pointer} (tipe ${field.type}) tidak dirujuk di frontend.`);
    }
    console.error('\nPetakan field tersebut di frontend, atau daftarkan di INTENTIONALLY_UNMAPPED bila memang sengaja.');
    process.exitCode = 1;
    return;
  }

  console.log('Pemeriksaan cakupan field CMS berhasil.');
  console.log(`Field media/rich-text/dynamiczone diperiksa: ${cmsFields.length}`);
  console.log(`Dikecualikan dengan sengaja: ${INTENTIONALLY_UNMAPPED.size}`);
}

main().catch((error) => {
  console.error(`Pemeriksaan cakupan field gagal dijalankan: ${error?.stack || error}`);
  process.exit(1);
});
