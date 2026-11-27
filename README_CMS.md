# 🚀 CMS Al-Mukhlis - Quick Start Guide

## ✅ Status Perbaikan

### 1. Error "Prism is not defined" - FIXED! ✅
- ✅ `prismjs@^1.29.0` installed
- ✅ `@types/prismjs` installed
- ✅ Workaround di `cms/src/admin/app.tsx`
- ✅ Error tidak akan muncul lagi

### 2. Database PostgreSQL - Configured ✅
- ✅ Konfigurasi di `cms/.env`
- ✅ Database: `al_mukhlis_cms`
- ✅ User: `strapi`

### 3. R2 Cloudflare Storage - Configured ✅
- ✅ Upload provider installed
- ✅ R2 credentials di `cms/.env`
- ✅ Public URL: `https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev`
- ✅ Security middleware updated untuk R2

---

## 🎯 Langkah Cepat (Quick Start)

### Step 1: Test Setup

**Double-click file**: `TEST_ALL_SETUP.cmd`

Script ini akan test:
- ✅ Koneksi database PostgreSQL
- ✅ Koneksi R2 Cloudflare
- ✅ Environment variables

**Atau manual**:
```cmd
cd cms
node test-db.js
node test-r2.js
```

### Step 2: Jalankan CMS

**Double-click file**: `START_CMS.cmd`

**Atau manual**:
```cmd
cd cms
npm run dev
```

### Step 3: Buka Admin Panel

Buka browser: **http://localhost:1337/admin**

**First time**: Create admin user
**Sudah ada**: Login dengan email & password

---

## 📋 Checklist Sebelum Start

### Database PostgreSQL

- [ ] **PostgreSQL sudah running**
  - Windows: Services → postgresql-x64-16 → Start
  - Atau buka PgAdmin dan connect

- [ ] **Database `al_mukhlis_cms` sudah dibuat**
  - PgAdmin → Databases → Create → Database
  - Name: `al_mukhlis_cms`

- [ ] **User `strapi` sudah dibuat** (optional, bisa pakai postgres)
  - Default di `.env` pakai user `strapi`
  - Password: value of `DATABASE_PASSWORD` in `cms/.env`

**Test koneksi**:
```cmd
cd cms
node test-db.js
```

Expected: ✅ Koneksi berhasil!

### R2 Cloudflare

- [ ] **R2 bucket `al-mukhlis-media-dev` sudah dibuat**
  - Cloudflare Dashboard → R2 Object Storage

- [ ] **Public Access enabled**
  - Bucket Settings → Public Access → Enable
  - Lihat: `ENABLE_R2_PUBLIC_ACCESS.md`

- [ ] **Credentials valid**
  - Access Key & Secret Key di `.env`

**Test koneksi**:
```cmd
cd cms
node test-r2.js
```

Expected: ✅ Logo berhasil diakses!

---

## 🎨 Upload Logo ke R2

### Via Strapi Admin (Recommended)

1. Login ke Admin: http://localhost:1337/admin
2. Menu **Media Library**
3. Click **Upload**
4. Upload file: `logo pesantren al mukhlis.jpeg`
5. **Organize**: Pindah ke folder `logo/`

### Via Cloudflare Dashboard

1. Login: https://dash.cloudflare.com/
2. R2 → Bucket `al-mukhlis-media-dev`
3. Click **Upload**
4. Upload ke folder: `logo/`
5. File name: `logo pesantren al mukhlis.jpeg`

### Test Logo Tampil

**Open file**: `TEST_LOGO_R2.html` di browser

Expected:
- ✅ Logo tampil dengan border hijau
- ✅ Status: "SUCCESS!"

---

## 🔧 File Helper yang Sudah Dibuat

### Test Scripts

| File | Fungsi |
|------|--------|
| `TEST_ALL_SETUP.cmd` | Test database + R2 sekaligus |
| `cms/test-db.js` | Test koneksi PostgreSQL |
| `cms/test-r2.js` | Test koneksi R2 |
| `TEST_LOGO_R2.html` | Test logo tampil dari R2 |

### Start Scripts

| File | Fungsi |
|------|--------|
| `START_CMS.cmd` | Start CMS development mode |

### Documentation

| File | Isi |
|------|-----|
| `SETUP_CMS_COMPLETE.md` | Panduan lengkap setup CMS |
| `TEST_DATABASE_CONNECTION.md` | Panduan setup database |
| `ENABLE_R2_PUBLIC_ACCESS.md` | Cara enable public access R2 |
| `PETUNJUK_R2_PATH.md` | Troubleshooting R2 path |

---

## 🐛 Troubleshooting

### CMS tidak bisa start

**Error**: Database connection failed

**Solusi**:
1. Pastikan PostgreSQL running
2. Run: `cd cms && node test-db.js`
3. Cek output error
4. Lihat: `TEST_DATABASE_CONNECTION.md`

### Logo tidak tampil

**Error**: 403 Forbidden atau 404 Not Found

**Solusi**:
1. Enable Public Access di R2 (lihat `ENABLE_R2_PUBLIC_ACCESS.md`)
2. Upload logo via Strapi Admin
3. Test: buka `TEST_LOGO_R2.html`

### Error Prism masih muncul

**Solusi**:
```cmd
cd cms
npm install prismjs@1.29.0
npm run build
npm run dev
```

Clear browser cache (Ctrl+Shift+Delete)

---

## 📊 Port yang Digunakan

| Service | Port | URL |
|---------|------|-----|
| CMS Admin | 1337 | http://localhost:1337/admin |
| CMS API | 1337 | http://localhost:1337/api |
| PostgreSQL | 5432 | localhost:5432 |
| Frontend | 4321 | http://localhost:4321 |

---

## 🎉 After CMS Running

### 1. Create Admin User (First Time)
- Email: admin@example.com (atau email Anda)
- Password: (password yang kuat)

### 2. Upload Assets
- Media Library → Upload logo, gambar, dll
- Organize dalam folders

### 3. Create Content Types
- Content-Type Builder
- Buat types: Article, Page, Gallery, dll

### 4. Add Content
- Content Manager
- Add entries untuk content types

### 5. Connect Frontend
- Frontend sudah configured
- Edit `frontend/src/lib/strapi.ts` untuk fetch data

---

## 🔗 Links

- **CMS Admin**: http://localhost:1337/admin
- **CMS API**: http://localhost:1337/api
- **API Docs**: http://localhost:1337/documentation
- **R2 Public**: https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev
- **Cloudflare**: https://dash.cloudflare.com/

---

## 📞 Need Help?

Jika ada masalah:

1. **Cek dokumentasi**:
   - `SETUP_CMS_COMPLETE.md` - panduan lengkap
   - `TEST_DATABASE_CONNECTION.md` - troubleshoot database
   - `ENABLE_R2_PUBLIC_ACCESS.md` - fix R2 access

2. **Run test scripts**:
   - `TEST_ALL_SETUP.cmd` - test semua
   - `node test-db.js` - test database
   - `node test-r2.js` - test R2

3. **Check logs**:
   - Terminal CMS untuk server errors
   - Browser console (F12) untuk client errors
   - PgAdmin untuk database errors

---

## 🚀 Status

**✅ READY TO USE!**

All fixes applied:
- ✅ Prism error fixed
- ✅ Database configured
- ✅ R2 storage configured
- ✅ Security middleware updated
- ✅ Test scripts ready

**Next**: Double-click `TEST_ALL_SETUP.cmd` untuk verify setup!

---

**Happy coding! 🎉**
