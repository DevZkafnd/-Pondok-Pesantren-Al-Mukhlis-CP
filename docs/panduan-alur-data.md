# Panduan Alur Data: Strapi → Frontend

Dokumen ini menjelaskan bagaimana konten dari CMS (Strapi) sampai ke halaman
Astro, agar tidak terulang bug "data CMS tidak tampil lengkap di web" (mis.
gambar markdown di field `content` hilang di halaman detail).

## Alur singkat

```
Strapi (REST)  →  src/lib/strapi.ts  →  src/lib/content.ts  →  komponen .astro
   │                    │                      │                      │
 konten asli      fetch + tipe + cache   normalisasi ke bentuk    render set:html
 (richtext,        (populate media)       halaman + HTML aman      / MediaImage
  media, dll)                             + URL media publik
```

1. **`src/lib/strapi.ts`** — akses REST API. Setiap fungsi (`getArticles`,
   `getGalleries`, …) men-`populate` **semua** field media/relasi yang
   dibutuhkan, punya tipe TS eksplisit, dan cache singkat 20 detik yang bisa
   dibersihkan lewat `clearStrapiCache()` (`POST /api/revalidate`).
2. **`src/lib/content.ts`** — menyatukan jalur CMS dan jalur seed (fallback)
   ke **satu bentuk tipe** yang sama. Di sini:
   - rich text/markdown → HTML aman lewat `richTextHtml()` (menggunakan
     `richTextToHtml` dari `utils.ts`);
   - URL media di dalam HTML → absolut/publik lewat `rewriteContentMediaUrls()`
     (dari `media.ts`);
   - media relasi → URL publik lewat `getStrapiMediaUrl()`, yang juga
     menyembunyikan foto `risiko_izin === 'tinggi'`;
   - **jalur seed menghasilkan HTML yang sama** (mis. `seedParagraphsHtml`)
     sehingga perilaku konsisten.
3. **Komponen / halaman `.astro`** — merender HTML dengan `set:html`
   (`<Fragment set:html={...} />`) di dalam pembungkus berkelas `.prose`, atau
   media dengan komponen `MediaImage.astro`.

## Aturan penting (jangan dilanggar)

- **Jangan pakai `plainText()` untuk field rich text yang punya gambar.** Itu
  justru membuang gambar/formatting — akar bug sebelumnya. Gunakan
  `richTextHtml()`.
- **HTML hanya boleh disanitasi terhadap tag/atribut berbahaya** (`<script>`,
  `on*`, `javascript:`) oleh `sanitizeHtml()` di `utils.ts`. Jangan membuang
  `<img>`, `<figure>`, `<a>`, `<table>`, dll.
- **URL media harus absolut & publik** (`https://media.ponpesalmukhlis.id/...`).
  Pola `cms:1337`, `localhost`, `127.0.0.1`, dan `*.r2.dev` otomatis ditulis
  ulang oleh `rewriteContentMediaUrls()`/`getStrapiMediaUrl()`.
- **Kebijakan privasi tetap berlaku:** foto `risiko_izin === 'tinggi'` dan entri
  `needsConfirmation` disembunyikan. Ini hanya berlaku untuk manifest media lokal
  (`src/data/media-manifest.json`), **bukan** untuk gambar di dalam rich text.
  Jangan mengubah `media-manifest.json`.
- **Field kosong tetap tampil** dengan default wajar (mis. "Materi pelajaran akan
  segera dilengkapi."), bukan menghilang tanpa jejak.

## Realtime (invalidation cache)

Strapi (`cms/src/index.ts`) memanggil `POST /api/revalidate` setiap kali konten
`api::*` berubah. Sejak perbaikan ini, perubahan **media upload**
(`plugin::upload.file`) juga memicu revalidate, sehingga mengganti/menghapus foto
langsung memperbarui halaman.

## Pengujian

- **`npm run verify:cms`** — membandingkan jumlah gambar pada data CMS asli
  (Strapi) dengan jumlah `<img>` di HTML frontend, dan memastikan tidak ada host
  internal (`cms:1337`, `localhost`, `r2.dev`). Cetak PASS/FAIL per entri.
  Butuh CMS + frontend hidup:
  ```bash
  STRAPI_URL=https://cms.ponpesalmukhlis.id SITE_URL=https://ponpesalmukhlis.id node ./scripts/verify-cms-render.mjs
  ```
- **`npm run check:fields`** — memastikan setiap field media/rich-text/dynamiczone
  di skema CMS punya pemetaan di frontend. Gagal bila ada field baru tanpa
  pemetaan (kecuali didaftarkan di `INTENTIONALLY_UNMAPPED` dengan alasan).
  Otomatis dijalankan sebelum `npm run build`.

## Diagram tabel pemetaan (ringkas)

| Tipe konten (CMS) | Field kaya/media | Fungsi normalisasi | Halaman |
| --- | --- | --- | --- |
| `article` | `content`, `cover` | `mapArticle` / `richTextHtml` | `/berita`, `/berita/[slug]` |
| `announcement` | `body`, `attachments`, `highlightImage` | `mapAnnouncement` | `/pengumuman/[slug]` |
| `event` | `description`, `cover`, `endDate` | `mapEvent` | `/agenda/[slug]` |
| `gallery` | `cover`, `photos[].photo` | `getGaleriAlbums` | `/galeri` |
| `teacher` | `bio`, `photo` | `getPengajar` | `/profil/pengajar/[slug]` |
| `extracurricular` | `description`, `photo`, `gallery` | `getEkstrakurikulerBySlug` | `/program/ekstrakurikuler/[slug]` |
| `subject` | `material` | `getProgram` | `/program/pelajaran/[slug]` |
| `annual-activity` | `description`, `photo` | `getProgram` | `/program/kegiatan` |
| `pesantren-profile` | `history`, `vision`, `values` | `getProfil` | `/profil`, `/profil/tentang` |
| `new-student-info` | `description`, `howToRegister`, `poster` | `getSantriBaru` | `/pendaftaran` |
