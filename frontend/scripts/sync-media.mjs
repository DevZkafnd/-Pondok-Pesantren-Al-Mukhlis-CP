import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(frontendRoot, '.env');
const publicMediaDir = path.join(frontendRoot, 'public', 'media');
const manifestOutput = path.join(frontendRoot, 'src', 'data', 'media-manifest.json');
const allowedFolders = new Set(['banner', 'kegiatan', 'fasilitas', 'orang', 'poster']);

function parseEnv(contents) {
  const values = {};
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

function parseCsv(contents) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < contents.length; index += 1) {
    const character = contents[index];
    if (quoted) {
      if (character === '"' && contents[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"' && value.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(value);
      value = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && contents[index + 1] === '\n') index += 1;
      row.push(value);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  const [headers, ...records] = rows;
  if (!headers) throw new Error('CSV manifest tidak memiliki header.');
  return records.map((record) =>
    Object.fromEntries(headers.map((header, index) => [header.trim(), (record[index] ?? '').trim()])),
  );
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    throw error;
  }
}

async function findMediaRoot(startPath) {
  const candidates = [
    startPath,
    path.join(startPath, 'aset-terpilih'),
    path.join(startPath, path.basename(startPath)),
  ];

  for (const candidate of candidates) {
    if (await exists(path.join(candidate, 'manifest-terpilih.csv'))) return candidate;
  }

  const entries = await readdir(startPath, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(startPath, entry.name);
    if (await exists(path.join(candidate, 'manifest-terpilih.csv'))) return candidate;
  }

  throw new Error(`manifest-terpilih.csv tidak ditemukan di folder media: ${startPath}`);
}

function numberOrNull(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

const env = {
  ...parseEnv(await readFile(envPath, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  })),
  ...process.env,
};

const mediaDirSetting = env.LOCAL_MEDIA_DIR;
if (!mediaDirSetting) {
  throw new Error('LOCAL_MEDIA_DIR belum diatur di frontend/.env.');
}
const hideHighRiskMedia = process.argv.includes('--public') || env.PUBLIC_HIDE_HIGH_RISK_MEDIA === 'true';

const configuredPath = path.resolve(frontendRoot, mediaDirSetting);
const sourceRoot = await findMediaRoot(configuredPath);
const sourceManifest = path.join(sourceRoot, 'manifest-terpilih.csv');
const manifestCsv = await readFile(sourceManifest, 'utf8');
const manifestRows = parseCsv(manifestCsv);

await rm(publicMediaDir, { recursive: true, force: true });
await mkdir(publicMediaDir, { recursive: true });
await mkdir(path.dirname(manifestOutput), { recursive: true });

const missingFiles = [];
const manifest = [];
let copiedFiles = 0;
let withheldFiles = 0;

for (const row of manifestRows) {
  const objectKey = row.object_key;
  const fileName = row.file;
  const segments = objectKey.split('/');
  const folder = segments[0];
  const extension = path.extname(fileName);

  if (
    !allowedFolders.has(folder) ||
    segments.length !== 2 ||
    segments.some((segment) => !segment || segment === '.' || segment === '..') ||
    path.basename(fileName) !== fileName ||
    !extension
  ) {
    throw new Error(`Baris manifest memiliki path yang tidak valid: ${objectKey}, ${fileName}`);
  }

  const sourceFile = path.join(sourceRoot, folder, fileName);
  const outputFile = path.join(publicMediaDir, `${objectKey}${extension}`);
  const available = await exists(sourceFile);
  const withheld = hideHighRiskMedia && row.risiko_izin === 'tinggi';

  if (available && !withheld) {
    await mkdir(path.dirname(outputFile), { recursive: true });
    await copyFile(sourceFile, outputFile);
    copiedFiles += 1;
  } else if (available && withheld) {
    withheldFiles += 1;
  } else {
    missingFiles.push(fileName);
  }

  const { catatan: _notes, lebar, tinggi, kb, ...publicFields } = row;
  manifest.push({
    ...publicFields,
    lebar: numberOrNull(lebar),
    tinggi: numberOrNull(tinggi),
    kb: numberOrNull(kb),
    available,
  });
}

await writeFile(manifestOutput, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`Media source: ${sourceRoot}`);
console.log(`Disalin ke public/media: ${copiedFiles}/${manifest.length} file`);
if (withheldFiles > 0) console.log(`Foto risiko izin tinggi tidak disalin: ${withheldFiles}`);
console.log(`Manifest publik: ${path.relative(frontendRoot, manifestOutput)}`);
if (missingFiles.length > 0) {
  console.warn(`File sumber belum ditemukan (${missingFiles.length}): ${missingFiles.join(', ')}`);
}
