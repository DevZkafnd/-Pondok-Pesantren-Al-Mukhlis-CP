#!/usr/bin/env node
/**
 * FASE C — Seed aset `aset-terpilih/` ke Cloudflare R2 + daftarkan ke Media Library Strapi.
 *
 * Prinsip:
 *  - Upload langsung lewat S3-compatible API R2 (kontrol penuh atas Key / Content-Type / Cache-Control).
 *  - Key stabil mengikuti kolom `object_key` di manifest: banner/…, fasilitas/…, kegiatan/…, orang/…, poster/…
 *  - Idempotent: HEAD dulu -> lewati bila ukuran + ETag (MD5) sudah sama. `--force` untuk menimpa.
 *  - `--dry-run` untuk simulasi tanpa menulis apa pun (R2 maupun DB).
 *  - Kredensial HANYA dibaca dari cms/.env (R2_*), tidak pernah ditulis di kode.
 *
 * Pemakaian (dari folder `cms/`):
 *   node scripts/seed-r2.mjs --dry-run
 *   node scripts/seed-r2.mjs
 *   node scripts/seed-r2.mjs --force
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CMS_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const ASSET_ROOT = path.join(REPO_ROOT, 'aset-terpilih');
const MANIFEST_PATH = path.join(ASSET_ROOT, 'manifest-terpilih.csv');
const LOGO_SOURCE = path.resolve(CMS_ROOT, '..', 'frontend', 'src', 'assets', 'brand', 'logo-original.jpeg');
const LOGO_KEY = 'logo/logo pesantren al mukhlis.jpeg';

const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const FORCE = args.has('--force');

const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const log = (...a) => console.log(...a);
const warn = (...a) => console.warn(...a);

function loadEnv() {
  // Muat cms/.env tanpa dependensi tambahan (Node >= 20.12).
  try {
    process.loadEnvFile(path.join(CMS_ROOT, '.env'));
  } catch {
    warn('[env] cms/.env tidak terbaca lewat process.loadEnvFile, mengandalkan environment yang ada.');
  }
}

function readEnv() {
  const cfg = {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET,
    endpoint: process.env.R2_ENDPOINT,
    region: process.env.R2_REGION || 'auto',
    publicUrl: (process.env.R2_PUBLIC_URL || '').replace(/\/+$/, ''),
  };
  const missing = Object.entries(cfg)
    .filter(([k, v]) => !v && k !== 'region')
    .map(([k]) => k);
  if (missing.length) {
    throw new Error(
      `Variabel R2 belum lengkap di cms/.env: ${missing.join(', ')}. ` +
        'Isi R2_BUCKET, R2_ACCOUNT_ID/R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL.'
    );
  }
  return cfg;
}

/** Parser CSV minimal yang mendukung tanda kutip ganda dan koma di dalam field. */
function parseCsv(text) {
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
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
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
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => String(v).trim() !== ''));
}

function csvToObjects(text) {
  const rows = parseCsv(text);
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cells) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim();
    });
    return obj;
  });
}

function md5File(filePath) {
  return crypto.createHash('md5').update(fs.readFileSync(filePath)).digest('hex');
}

function listFilesRecursive(dir, base = dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFilesRecursive(full, base, out);
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

function buildAssetsFromManifest(rows) {
  return rows.map((row) => {
    // `object_key` di manifest tidak memuat ekstensi (mis. "banner/banner-beranda"),
    // sedangkan nama file asli memuat ekstensi ("banner-beranda.webp").
    // Key R2 final = folder dari object_key + nama file yang sudah di-slug (ekstensi tetap).
    const keyNoExt = String(row.object_key || '').replace(/^\/+/, '');
    const folder = keyNoExt.split('/')[0];
    const localName = row.file
      ? path.basename(row.file)
      : keyNoExt.split('/').slice(1).join('/');
    const ext = path.extname(localName).toLowerCase();
    const hashName = path.basename(localName, path.extname(localName));
    const objectKey = `${folder}/${hashName}${ext}`;
    const localPath = path.join(ASSET_ROOT, folder, localName);

    return {
      objectKey,
      folder,
      hashName,
      ext,
      localPath,
      localName,
      exists: fs.existsSync(localPath),
      size: fs.existsSync(localPath) ? fs.statSync(localPath).size : 0,
      alternativeText: row.alt_text || '',
      caption: row.bagian || '',
      pages: row.halaman || '',
      role: row.peran || '',
      risk: row.risiko_izin || '',
      note: row.catatan || '',
      width: Number(row.lebar) || null,
      height: Number(row.tinggi) || null,
    };
  });
}

function reportManifestVsDisk(assets) {
  const diskFiles = listFilesRecursive(ASSET_ROOT).filter((f) => f !== 'manifest-terpilih.csv');
  const manifestPaths = new Set(assets.map((a) => `${a.folder}/${a.localName}`));

  const missingOnDisk = assets.filter((a) => !a.exists).map((a) => a.objectKey);
  const notInManifest = diskFiles.filter((f) => !manifestPaths.has(f));

  log('\n=== Cek manifest vs file di disk ===');
  log(`Kolom manifest: object_key, file, halaman, bagian, peran, alt_text, risiko_izin, catatan, lebar, tinggi, kb`);
  log(`Baris manifest: ${assets.length} | File di disk: ${diskFiles.length}`);
  if (missingOnDisk.length) {
    warn(`[!] Ada di CSV tapi TIDAK ada di disk (${missingOnDisk.length}):`);
    missingOnDisk.forEach((k) => warn(`    - ${k}`));
  } else {
    log('Semua entri CSV ditemukan di disk.');
  }
  if (notInManifest.length) {
    warn(`[!] Ada di disk tapi TIDAK ada di CSV (${notInManifest.length}):`);
    notInManifest.forEach((f) => warn(`    - ${f}`));
  } else {
    log('Tidak ada file disk yang belum tercatat di CSV.');
  }
  return { missingOnDisk, notInManifest };
}

async function main() {
  loadEnv();
  const cfg = readEnv();

  const awsS3 = require('@aws-sdk/client-s3');
  const { S3Client, HeadObjectCommand, PutObjectCommand } = awsS3;

  const s3 = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    forcePathStyle: true,
  });

  const rows = csvToObjects(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const assets = buildAssetsFromManifest(rows);
  reportManifestVsDisk(assets);

  // Logo: tidak ada di manifest, tapi wajib ada di R2 (dipakai header/favicon frontend).
  if (fs.existsSync(LOGO_SOURCE)) {
    assets.push({
      objectKey: LOGO_KEY,
      folder: 'logo',
      hashName: path.basename(LOGO_KEY, path.extname(LOGO_KEY)),
      ext: path.extname(LOGO_KEY).toLowerCase(),
      localPath: LOGO_SOURCE,
      localName: path.basename(LOGO_KEY),
      exists: true,
      size: fs.statSync(LOGO_SOURCE).size,
      alternativeText: 'Logo Pondok Pesantren Al-Mukhlis',
      caption: 'Logo',
      pages: 'Semua halaman',
      role: 'logo',
      risk: 'rendah',
      note: 'Aset final, tidak diubah',
      width: null,
      height: null,
      isExtra: true,
    });
  }

  log(`\n=== FASE C: upload ${assets.length} aset ke R2 ===`);
  log(`Bucket  : ${cfg.bucket}`);
  log(`Endpoint: ${cfg.endpoint}`);
  log(`Mode    : ${DRY_RUN ? 'DRY-RUN (tanpa tulis)' : FORCE ? 'FORCE (timpa)' : 'normal (idempotent)'}`);

  const summary = {
    perFolder: {},
    uploaded: 0,
    skipped: 0,
    failed: 0,
    errors: [],
    dbCreated: 0,
    dbUpdated: 0,
    results: [],
  };

  const bump = (folder) => {
    summary.perFolder[folder] = summary.perFolder[folder] || { total: 0, uploaded: 0, skipped: 0, failed: 0 };
  };

  for (const asset of assets) {
    bump(asset.folder);
    summary.perFolder[asset.folder].total += 1;

    if (!asset.exists) {
      summary.failed += 1;
      summary.perFolder[asset.folder].failed += 1;
      summary.errors.push(`${asset.objectKey}: file lokal tidak ditemukan (${asset.localPath})`);
      continue;
    }

    const contentType = MIME_BY_EXT[asset.ext] || 'application/octet-stream';
    const localMd5 = md5File(asset.localPath);
    let remote = null;

    if (!FORCE) {
      try {
        remote = await s3.send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: asset.objectKey }));
      } catch (err) {
        if (!(err?.$metadata?.httpStatusCode === 404 || err?.name === 'NotFound')) {
          warn(`[head] ${asset.objectKey}: ${err?.message || err}`);
        }
      }
    }

    const sameSize = remote ? Number(remote.ContentLength) === asset.size : false;
    const sameEtag = remote ? String(remote.ETag || '').replace(/"/g, '') === localMd5 : false;
    const sameType = remote ? String(remote.ContentType || '') === contentType : false;
    const sameCache = remote ? String(remote.CacheControl || '') === CACHE_CONTROL : false;
    const isUpToDate = !FORCE && remote && sameSize && sameEtag && sameType && sameCache;

    if (isUpToDate) {
      summary.skipped += 1;
      summary.perFolder[asset.folder].skipped += 1;
      log(`  = lewati  ${asset.objectKey} (sudah ada, ${asset.size} B)`);
      summary.results.push({ ...asset, action: 'skipped', etag: localMd5, contentType });
      continue;
    }

    const reason = !remote ? 'belum ada' : FORCE ? 'force' : 'berbeda (ukuran/ETag)';
    if (DRY_RUN) {
      summary.uploaded += 1;
      summary.perFolder[asset.folder].uploaded += 1;
      log(`  + AKAN UPLOAD ${asset.objectKey} (${asset.size} B, ${contentType}, ${reason})`);
      summary.results.push({ ...asset, action: 'would-upload', etag: localMd5, contentType });
      continue;
    }

    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: asset.objectKey,
          Body: fs.readFileSync(asset.localPath),
          ContentType: contentType,
          CacheControl: CACHE_CONTROL,
        })
      );
      summary.uploaded += 1;
      summary.perFolder[asset.folder].uploaded += 1;
      log(`  + upload ${asset.objectKey} (${asset.size} B, ${contentType})`);
      summary.results.push({ ...asset, action: 'uploaded', etag: localMd5, contentType });
    } catch (err) {
      summary.failed += 1;
      summary.perFolder[asset.folder].failed += 1;
      summary.errors.push(`${asset.objectKey}: ${err?.message || err}`);
      warn(`  x GAGAL ${asset.objectKey}: ${err?.message || err}`);
    }
  }

  // --- Daftarkan ke Media Library Strapi ---
  log('\n=== Daftarkan metadata ke Media Library Strapi ===');
  if (DRY_RUN) {
    log('[dry-run] Langkah registrasi DB dilewati (tidak boot Strapi).');
  } else {
    const { compileStrapi, createStrapi } = require('@strapi/strapi');
    process.chdir(CMS_ROOT);

    // compileStrapi() menjaga dist/ tetap sinkron dengan src/ (penting untuk Strapi TS).
    // Bila kompilasi gagal (exit 1 tanpa pesan), fallback ke dist/ yang sudah ada.
    let appContext;
    try {
      appContext = await compileStrapi();
    } catch {
      warn('[db] compileStrapi gagal, memakai dist/ yang ada.');
      appContext = { appDir: CMS_ROOT, distDir: path.join(CMS_ROOT, 'dist') };
    }
    if (!fs.existsSync(path.join(appContext.distDir, 'src', 'api'))) {
      appContext = { appDir: CMS_ROOT, distDir: path.join(CMS_ROOT, 'dist') };
    }

    const app = await createStrapi(appContext).load();
    app.log.level = 'error';

    try {
      const UPLOAD_MODEL = 'plugin::upload.file';
      const attrs = Object.keys(app.db.metadata.get(UPLOAD_MODEL).attributes || {});
      const can = (name) => attrs.includes(name);

      for (const asset of summary.results) {
        if (!asset.exists) continue;

        // Strapi v5 TIDAK punya kolom `path`; provider aws-s3 membentuk Key R2 dari
        // `hash` + `ext`. Agar penghapusan media (provider.delete) menunjuk objek yang
        // benar, `hash` disimpan sebagai key lengkap tanpa ekstensi (mis. "banner/banner-beranda").
        const hashFullKey = asset.ext ? asset.objectKey.slice(0, -asset.ext.length) : asset.objectKey;

        const existing = await app.db.query(UPLOAD_MODEL).findOne({ where: { hash: hashFullKey } });

        const data = {};
        if (can('name')) data.name = asset.hashName;
        if (can('alternativeText')) data.alternativeText = asset.alternativeText || null;
        if (can('caption')) data.caption = asset.caption || null;
        if (can('hash')) data.hash = hashFullKey;
        if (can('ext')) data.ext = asset.ext;
        if (can('mime')) data.mime = asset.contentType;
        // `size` di Strapi disimpan dalam KB (lihat formatFileInfo -> bytesToKbytes).
        if (can('size')) data.size = Math.round((asset.size / 1024) * 100) / 100;
        if (can('width')) data.width = asset.width || null;
        if (can('height')) data.height = asset.height || null;
        if (can('url')) data.url = `${cfg.publicUrl}/${asset.objectKey}`;
        if (can('previewUrl')) data.previewUrl = null;
        if (can('provider')) data.provider = 'aws-s3';
        if (can('folderPath')) data.folderPath = `/${asset.folder}`;

        if (existing) {
          await app.db.query(UPLOAD_MODEL).update({ where: { id: existing.id }, data });
          summary.dbUpdated += 1;
        } else {
          await app.db.query(UPLOAD_MODEL).create({ data });
          summary.dbCreated += 1;
        }
      }
    } finally {
      await app.destroy();
    }
  }

  // --- Ringkasan ---
  log('\n=== Ringkasan Fase C ===');
  for (const [folder, s] of Object.entries(summary.perFolder)) {
    log(`  ${folder.padEnd(10)} total=${s.total} upload=${s.uploaded} lewati=${s.skipped} gagal=${s.failed}`);
  }
  log(`  TOTAL      upload=${summary.uploaded} lewati=${summary.skipped} gagal=${summary.failed}`);
  if (!DRY_RUN) log(`  DB         dibuat=${summary.dbCreated} diperbarui=${summary.dbUpdated}`);
  if (summary.errors.length) {
    warn('\nKesalahan:');
    summary.errors.forEach((e) => warn(`  - ${e}`));
  }
  log(`\nContoh URL publik: ${cfg.publicUrl}/${assets[0]?.objectKey || ''}`);

  if (summary.failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
