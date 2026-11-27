# Troubleshooting R2 Storage - ERR_CONNECTION_REFUSED

## Masalah yang Ditemukan

Error `ERR_CONNECTION_REFUSED` pada file gambar (banner-beranda.webp, poster-ppdb.webp) menunjukkan bahwa:
1. Browser mencoba load gambar dari URL yang salah
2. URL media tidak mengarah ke R2 Cloudflare yang benar
3. R2 public access mungkin belum dikonfigurasi dengan benar

## Solusi yang Diterapkan

### 1. Middleware Media URL Transform (CMS)

**File**: `cms/src/middlewares/media-url-transform.ts`

Middleware ini memastikan semua URL media yang dikembalikan oleh Strapi API adalah **full R2 URL**, bukan path relatif.

**Cara kerja**:
- Interceptor response dari API
- Transform semua field `url` di media objects
- Mengubah `/uploads/...` menjadi `https://pub-xxx.r2.dev/uploads/...`

### 2. Update Plugin Configuration (CMS)

**File**: `cms/config/plugins.ts`

Update konfigurasi upload provider untuk memastikan:
- `baseUrl` diset ke `R2_PUBLIC_URL`
- Credentials disimpan di dalam `s3Options.credentials`
- `rootPath` kosong agar path tidak ada prefix tambahan

### 3. Update Media Helper (Frontend)

**File**: `frontend/src/lib/media.ts`

Perbaikan fungsi `getR2Url()` dan `getStrapiMediaUrl()`:
- Handle `null` dan `undefined`
- Handle URL yang sudah full (http/https)
- Handle path relatif dengan/tanpa leading slash
- Defensive coding untuk berbagai format input

### 4. Update Middlewares Config

**File**: `cms/config/middlewares.ts`

Tambahkan middleware `media-url-transform` **sebelum** middleware `no-cache` untuk memastikan URL sudah di-transform sebelum response dikirim.

## Cara Test

### 1. Test Koneksi R2

```bash
cd cms
node scripts/test-r2-connection.mjs
```

Script ini akan:
- Test koneksi ke R2 Cloudflare
- List file yang ada di bucket
- Verify HEAD request untuk sample file
- Tampilkan URL public untuk test manual

### 2. Test Upload File Baru

1. Buka Strapi Admin: `http://localhost:1337/admin`
2. Upload gambar baru di Media Library
3. Periksa URL yang dikembalikan (harus full R2 URL)
4. Test akses URL di browser

### 3. Test API Response

```bash
# Test API announcement dengan highlight image
curl http://localhost:1337/api/announcements?populate=highlightImage | json_pp
```

Pastikan field `url` di response adalah full URL seperti:
```json
{
  "url": "https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev/banner/banner-beranda.webp"
}
```

Bukan path relatif seperti:
```json
{
  "url": "/banner/banner-beranda.webp"
}
```

### 4. Test di Frontend

1. Start frontend: `npm run dev` (di folder frontend)
2. Buka browser DevTools > Network tab
3. Reload halaman
4. Periksa request ke gambar:
   - ✅ Harus ke `https://pub-xxx.r2.dev/...`
   - ❌ Bukan ke `http://localhost:4321/banner-beranda.webp`

## Checklist Debugging

Jika masih ada masalah, cek:

- [ ] **Environment Variables**: Pastikan `R2_PUBLIC_URL` di `cms/.env` dan `frontend/.env` sama
- [ ] **R2 Public Access**: Pastikan bucket R2 sudah enable public access di Cloudflare dashboard
- [ ] **CORS**: Pastikan R2 bucket allow CORS dari domain frontend
- [ ] **CMS Restart**: Restart Strapi setelah update config
- [ ] **Frontend Restart**: Restart dev server frontend
- [ ] **Browser Cache**: Clear browser cache atau gunakan Incognito mode
- [ ] **Network Tab**: Periksa actual URL yang di-request di browser DevTools

## Verifikasi Public Access R2

### Cara 1: Browser

Buka URL berikut di browser:
```
https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev/logo/logo%20pesantren%20al%20mukhlis.jpeg
```

Jika gambar tampil = ✅ Public access OK
Jika error 403/404 = ❌ Public access belum enable

### Cara 2: Cloudflare Dashboard

1. Login ke Cloudflare Dashboard
2. Pilih R2 > Bucket `al-mukhlis-media-dev`
3. Settings > Public Access
4. Pastikan **"Allow Public Access"** enabled
5. Pastikan Public URL domain sudah benar

## File yang Diubah

1. ✅ `cms/src/middlewares/media-url-transform.ts` (NEW)
2. ✅ `cms/config/middlewares.ts` (UPDATED)
3. ✅ `cms/config/plugins.ts` (UPDATED)
4. ✅ `frontend/src/lib/media.ts` (UPDATED)
5. ✅ `cms/scripts/test-r2-connection.mjs` (NEW)

## Next Steps

1. **Build & Restart CMS**:
   ```bash
   cd cms
   npm run build
   npm run dev
   ```

2. **Restart Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

3. **Test di Browser**:
   - Buka `http://localhost:4321`
   - Clear cache (Ctrl+Shift+R)
   - Periksa Network tab untuk verify URL media

4. **Verify R2 Public Access**:
   - Buka URL R2 public langsung di browser
   - Jika 403, enable public access di Cloudflare dashboard

## Referensi

- [Strapi AWS S3 Provider](https://market.strapi.io/providers/@strapi-provider-upload-aws-s3)
- [Cloudflare R2 Documentation](https://developers.cloudflare.com/r2/)
- [Strapi Upload Plugin](https://docs.strapi.io/dev-docs/plugins/upload)
