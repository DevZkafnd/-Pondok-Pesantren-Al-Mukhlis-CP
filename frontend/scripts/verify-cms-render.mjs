/**
 * Verifikasi render CMS dengan DATA ASLI (bukan seed).
 *
 * Skrip ini membandingkan jumlah gambar pada data Strapi dengan jumlah <img>
 * yang benar-benar muncul di HTML frontend, sehingga bug "data CMS tidak
 * tampil lengkap" (mis. gambar markdown di field `content` hilang) langsung
 * terdeteksi. Tanpa dependensi baru (memakai fetch bawaan Node >= 22).
 *
 * Pemakaian:
 *   node ./scripts/verify-cms-render.mjs
 *
 * Variabel lingkungan:
 *   STRAPI_URL  (default http://localhost:1337)
 *   SITE_URL    (default http://localhost:4321)
 *
 * Keluar dengan kode 1 bila ada entri FAIL.
 */

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:4321').replace(/\/+$/, '');
const FORBIDDEN_HOST_PATTERNS = [/:1337\b/, /\bcms\b/i, /localhost/i, /127\.0\.0\.1/, /\.r2\.dev\b/i];

let passCount = 0;
let failCount = 0;

function report(status, label, detail) {
  if (status === 'PASS') passCount += 1;
  else failCount += 1;
  const mark = status === 'PASS' ? 'PASS' : 'FAIL';
  console.log(`  [${mark}] ${label}${detail ? ` — ${detail}` : ''}`);
}

async function fetchText(url) {
  try {
    const response = await fetch(url, { headers: { Accept: 'text/html,application/json' } });
    if (!response.ok) return { ok: false, status: response.status, text: '' };
    return { ok: true, status: response.status, text: await response.text() };
  } catch (error) {
    return { ok: false, status: 0, text: String(error) };
  }
}

async function fetchStrapi(endpoint, query = {}) {
  const search = new URLSearchParams(query);
  const qs = search.toString();
  const result = await fetchText(`${STRAPI_URL}/api${endpoint}${qs ? `?${qs}` : ''}`);
  if (!result.ok) return null;
  try {
    return JSON.parse(result.text);
  } catch {
    return null;
  }
}

/** Hitung gambar markdown (`![](...)`) + tag <img> pada sebuah string. */
function countContentImages(value) {
  if (!value) return 0;
  const text = String(value);
  return (text.match(/!\[[^\]]*\]\([^)]*\)/g) || []).length + (text.match(/<img\b/gi) || []).length;
}

function countImgTags(html) {
  return (html.match(/<img\b/gi) || []).length;
}

function forbiddenHits(html) {
  return FORBIDDEN_HOST_PATTERNS.filter((pattern) => {
    const re = new RegExp(pattern.source, pattern.flags);
    return re.test(html);
  }).map((pattern) => pattern.source);
}

async function checkPage({ label, path, minImages }) {
  const url = `${SITE_URL}${path}`;
  const page = await fetchText(url);
  if (!page.ok) {
    report('FAIL', label, `halaman tidak dapat diambil (${page.status}) ${path}`);
    return;
  }
  const images = countImgTags(page.text);
  const forbidden = forbiddenHits(page.text);
  const problems = [];
  if (minImages !== undefined && images < minImages) {
    problems.push(`gambar ${images} < minimal ${minImages}`);
  }
  if (forbidden.length) problems.push(`host terlarang: ${forbidden.join(', ')}`);
  if (problems.length) report('FAIL', label, problems.join('; '));
  else report('PASS', label, `gambar ${images}${minImages !== undefined ? ` (min ${minImages})` : ''}`);
}

function section(title) {
  console.log(`\n${title}`);
}

async function main() {
  console.log('== Verifikasi render CMS (data asli) ==');
  console.log(`STRAPI_URL: ${STRAPI_URL}`);
  console.log(`SITE_URL  : ${SITE_URL}`);

  // Tolak cepat bila backend/frontend tidak hidup.
  const strapiProbe = await fetchStrapi('/articles', { 'pagination[pageSize]': 1, 'fields[0]': 'slug' });
  if (!strapiProbe) {
    console.error(`\nGAGAL: tidak dapat membaca ${STRAPI_URL}/api/articles. Pastikan CMS hidup.`);
    process.exit(1);
  }
  const siteProbe = await fetchText(`${SITE_URL}/`);
  if (!siteProbe.ok) {
    console.error(`\nGAGAL: tidak dapat membaca ${SITE_URL}/. Pastikan frontend hidup.`);
    process.exit(1);
  }

  /* --- Artikel / Berita --- */
  section('[A] Artikel (/berita/[slug])');
  const articles = await fetchStrapi('/articles', {
    'populate[cover]': 'true',
    'populate[category]': 'true',
    'pagination[pageSize]': 100,
  });
  const articleData = articles?.data ?? [];
  if (articleData.length === 0) {
    console.log('  (tidak ada artikel di CMS)');
  }
  for (const item of articleData) {
    // Halaman DETAIL: cover tidak dihitung; cover hanya dirender bila isi tanpa gambar.
    const contentImages = countContentImages(item.content);
    const expected = contentImages > 0 ? contentImages : (item.cover ? 1 : 0);
    await checkPage({
      label: `Artikel "${item.title}" (/berita/${item.slug})`,
      path: `/berita/${item.slug}`,
      minImages: expected,
    });
  }

  /* --- Pengumuman --- */
  section('[B] Pengumuman (/pengumuman/[slug])');
  const announcements = await fetchStrapi('/announcements', {
    'populate[highlightImage]': 'true',
    'populate[attachments]': 'true',
    'pagination[pageSize]': 100,
  });
  const announcementData = announcements?.data ?? [];
  if (announcementData.length === 0) console.log('  (tidak ada pengumuman di CMS)');
  for (const item of announcementData) {
    // Halaman DETAIL: cover tidak dihitung; lampiran berupa tautan, bukan <img>.
    const contentImages = countContentImages(item.body);
    const expected = contentImages > 0 ? contentImages : (item.highlightImage ? 1 : 0);
    await checkPage({
      label: `Pengumuman "${item.title}" (/pengumuman/${item.slug})`,
      path: `/pengumuman/${item.slug}`,
      minImages: expected,
    });
  }

  /* --- Agenda --- */
  section('[C] Agenda (/agenda/[slug])');
  const events = await fetchStrapi('/events', { 'populate[cover]': 'true', 'pagination[pageSize]': 100 });
  const eventData = events?.data ?? [];
  if (eventData.length === 0) console.log('  (tidak ada agenda di CMS)');
  for (const item of eventData) {
    // Halaman DETAIL: cover tidak dihitung; cover hanya dirender bila isi tanpa gambar.
    const contentImages = countContentImages(item.description);
    const expected = contentImages > 0 ? contentImages : (item.cover ? 1 : 0);
    await checkPage({
      label: `Agenda "${item.title}" (/agenda/${item.slug})`,
      path: `/agenda/${item.slug}`,
      minImages: expected,
    });
  }

  /* --- Galeri (semua album di satu halaman) --- */
  section('[D] Galeri (/galeri)');
  const galleries = await fetchStrapi('/galleries', {
    'populate[cover]': 'true',
    'populate[photos][populate][photo]': 'true',
    'pagination[pageSize]': 100,
  });
  const galleryData = galleries?.data ?? [];
  if (galleryData.length === 0) {
    console.log('  (tidak ada album galeri di CMS)');
  } else {
    const expected = galleryData.reduce(
      (total, album) => total + (album.photos?.length ?? 0) + (album.cover ? 1 : 0),
      0,
    );
    await checkPage({ label: `Galeri album CMS (${galleryData.length} album)`, path: '/galeri', minImages: expected });
  }

  /* --- Pengajar --- */
  section('[E] Pengajar (/profil/pengajar/[slug])');
  const teachers = await fetchStrapi('/teachers', { 'populate[photo]': 'true', 'pagination[pageSize]': 100 });
  const teacherData = teachers?.data ?? [];
  if (teacherData.length === 0) console.log('  (tidak ada pengajar di CMS)');
  for (const item of teacherData.slice(0, 20)) {
    const expected = countContentImages(item.bio) + (item.photo ? 1 : 0);
    await checkPage({
      label: `Pengajar "${item.name}" (/profil/pengajar/${item.slug})`,
      path: `/profil/pengajar/${item.slug}`,
      minImages: expected,
    });
  }

  /* --- Ekstrakurikuler --- */
  section('[F] Ekstrakurikuler (/program/ekstrakurikuler/[slug])');
  const extracurriculars = await fetchStrapi('/extracurriculars', {
    'populate[photo]': 'true',
    'populate[gallery]': 'true',
    'pagination[pageSize]': 100,
  });
  const extracurricularData = extracurriculars?.data ?? [];
  if (extracurricularData.length === 0) console.log('  (tidak ada ekstrakurikuler di CMS)');
  for (const item of extracurricularData) {
    const expected =
      countContentImages(item.description) + (item.photo ? 1 : 0) + (item.gallery?.length ?? 0);
    await checkPage({
      label: `Ekstrakurikuler "${item.name}" (/program/ekstrakurikuler/${slugify(item.name)})`,
      path: `/program/ekstrakurikuler/${slugify(item.name)}`,
      minImages: expected,
    });
  }

  /* --- Mata pelajaran --- */
  section('[G] Mata Pelajaran (/program/pelajaran/[slug])');
  const subjects = await fetchStrapi('/subjects', { 'pagination[pageSize]': 100 });
  const subjectData = subjects?.data ?? [];
  if (subjectData.length === 0) console.log('  (tidak ada mata pelajaran di CMS)');
  for (const item of subjectData) {
    const expected = countContentImages(item.material);
    const slug = slugify(`${item.group}-${item.name}`);
    await checkPage({
      label: `Mata pelajaran "${item.name}" (/program/pelajaran/${slug})`,
      path: `/program/pelajaran/${slug}`,
      minImages: expected,
    });
  }

  /* --- Kegiatan (bulanan/tahunan) & profil --- */
  section('[H] Halaman lain');
  const annual = await fetchStrapi('/annual-activities', { 'populate[photo]': 'true', 'pagination[pageSize]': 100 });
  const annualImages = (annual?.data ?? []).reduce(
    (total, item) => total + countContentImages(item.description) + (item.photo ? 1 : 0),
    0,
  );
  await checkPage({ label: 'Kegiatan (/program/kegiatan)', path: '/program/kegiatan', minImages: annualImages });

  const profile = await fetchStrapi('/pesantren-profile', { 'populate[heroImage]': 'true', 'populate[logo]': 'true' });
  const profileImages =
    countContentImages(profile?.data?.history) + countContentImages(profile?.data?.values);
  await checkPage({ label: 'Profil (/profil)', path: '/profil', minImages: profileImages ? 1 : undefined });
  await checkPage({ label: 'Tentang (/profil/tentang)', path: '/profil/tentang', minImages: undefined });
  await checkPage({ label: 'Pendaftaran (/pendaftaran)', path: '/pendaftaran', minImages: undefined });
  await checkPage({ label: 'Beranda (/)', path: '/', minImages: undefined });

  /* --- Ringkasan --- */
  console.log(`\nRingkasan: ${passCount} PASS, ${failCount} FAIL.`);
  if (failCount > 0) process.exitCode = 1;
}

function slugify(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

main().catch((error) => {
  console.error(`Verifikasi gagal: ${error?.stack || error}`);
  process.exit(1);
});
