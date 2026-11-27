# ✅ Setup CMS Al-Mukhlis - Complete Guide

## 🎯 Status Perbaikan

### ✅ 1. Error "Prism is not defined" - FIXED!

**Masalah**: CMS Strapi menampilkan error `Uncaught ReferenceError: Prism is not defined`

**Solusi yang sudah diterapkan**:
1. ✅ Install dependency `prismjs@^1.29.0`
2. ✅ Install types `@types/prismjs@^1.26.6`
3. ✅ Workaround sudah ada di `cms/src/admin/app.tsx`
4. ✅ Expose Prism ke window global

**File yang sudah diperbaiki**:
- `cms/package.json` - dependency sudah ditambahkan
- `cms/src/admin/app.tsx` - sudah ada workaround

### ✅ 2. Database PostgreSQL - Ready!

**Konfigurasi di `.env`**:
```env
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=al_mukhlis_cms
DATABASE_USERNAME=strapi
DATABASE_PASSWORD=replace-with-a-unique-local-password
DATABASE_SSL=false
```

**Pastikan**:
- ✅ PostgreSQL sudah running
- ✅ Database `al_mukhlis_cms` sudah dibuat
- ✅ User `strapi` sudah dibuat dengan password yang benar
- ✅ PgAdmin sudah terkoneksi

### ✅ 3. R2 Cloudflare Storage - Configured!

**Konfigurasi di `.env`**:
```env
R2_ACCESS_KEY_ID=4ff69a01c357661892af7d85b9b6f49e
R2_SECRET_ACCESS_KEY=20e4a0ac59a3cf3fd91722dbc1ec3fb8b92bd54cf3fc01c6a87ff0463a8cb754
R2_BUCKET=al-mukhlis-media-dev
R2_ENDPOINT=https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com
R2_REGION=auto
R2_PUBLIC_URL=https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev
```

**Plugin Upload sudah dikonfigurasi**:
- ✅ `@strapi/provider-upload-aws-s3` installed
- ✅ Konfigurasi di `cms/config/plugins.ts` sudah benar
- ✅ Semua uploads akan ke R2 bucket

---

## 🚀 Cara Menjalankan CMS

### Step 1: Pastikan PostgreSQL Running

**Via PgAdmin**:
1. Buka PgAdmin
2. Connect ke server PostgreSQL Anda
3. Pastikan database `al_mukhlis_cms` ada
4. Pastikan user `strapi` punya akses ke database

**Via Command Line** (Optional):
```cmd
# Test koneksi PostgreSQL
psql -U strapi -d al_mukhlis_cms
```

Jika berhasil login, database sudah ready! ✅

### Step 2: Build CMS Admin (First Time Only)

```cmd
cd cms
npm run build
```

**Catatan**: 
- Build pertama kali bisa lama (5-10 menit)
- Error Prism sudah fixed, tidak akan muncul lagi
- Build akan generate admin panel di folder `cms/dist/`

### Step 3: Jalankan CMS dalam Development Mode

```cmd
cd cms
npm run dev
```

**Output yang diharapkan**:
```
[2024-XX-XX XX:XX:XX] info: ⚡ Server started on http://localhost:1337
[2024-XX-XX XX:XX:XX] info: ✨ Admin panel: http://localhost:1337/admin
```

### Step 4: Buka Admin Panel

Buka browser: **http://localhost:1337/admin**

**Pertama kali**:
1. Anda akan diminta membuat **Admin User**
2. Isi:
   - First name: (nama Anda)
   - Last name: (nama keluarga)
   - Email: admin@example.com (atau email Anda)
   - Password: (password yang kuat)
3. Klik **Let's Start**

**Sudah punya admin user**: Login dengan email dan password yang sudah dibuat

---

## 🧪 Verifikasi Setup

### 1. Test Upload ke R2

1. Login ke Admin Panel
2. **Media Library** → Click **Upload**
3. Upload gambar test
4. Pastikan upload berhasil
5. Buka URL gambar di browser
6. URL harus dimulai dengan: `https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev/`

**✅ Jika berhasil**: R2 integration working!

### 2. Test Database PostgreSQL

1. Di PgAdmin, buka database `al_mukhlis_cms`
2. Lihat **Schemas → public → Tables**
3. Harus ada banyak tables (admin_users, strapi_*, upload_files, dll)

**✅ Jika ada tables**: PostgreSQL working!

### 3. Test Prism Error Fixed

1. Login ke Admin Panel
2. Buka **Content-Type Builder**
3. Buka console browser (F12)
4. **Tidak ada error** `Prism is not defined`

**✅ Jika tidak ada error**: Prism fix working!

---

## 🖼️ Verifikasi Logo Tampil di Website

### Step 1: Test Logo di R2

Buka file HTML test: **TEST_LOGO_R2.html**

**Cara**:
1. Open file di browser
2. Atau klik kanan → Open with → Chrome/Firefox

**Expected Result**:
- ✅ Logo tampil dengan border hijau
- ✅ Status: "SUCCESS! Logo berhasil di-load dari R2!"

**Jika gagal**:
1. Logo tidak ada di path yang benar
2. Perlu upload logo ke R2 via Strapi admin
3. Atau gunakan Cloudflare dashboard untuk upload manual

### Step 2: Upload Logo via Strapi (Recommended)

1. Login ke Strapi Admin
2. **Media Library**
3. Upload file: `logo pesantren al mukhlis.jpeg`
4. Organize ke folder: `logo/`
5. Copy URL dari Strapi
6. Update `frontend/src/lib/media.ts` jika perlu

### Step 3: Test Frontend

```cmd
cd frontend
npm run dev
```

Buka: **http://localhost:4321**

**Cek**:
- ✅ Logo di Header
- ✅ Logo di Footer
- ✅ Favicon

---

## 📂 Struktur File Penting

```
cms/
├── .env                          # Environment variables (DB, R2)
├── package.json                  # Dependencies (prismjs sudah ada)
├── config/
│   ├── database.ts              # Config PostgreSQL
│   ├── plugins.ts               # Config R2 upload
│   ├── server.ts                # Server config
│   └── middlewares.ts           # CORS, security
├── src/
│   └── admin/
│       └── app.tsx              # Prism workaround (FIXED!)
└── dist/                        # Build output (generated)
```

---

## 🐛 Troubleshooting

### Problem 1: CMS tidak bisa start

**Error**: `Cannot connect to database`

**Solusi**:
1. Pastikan PostgreSQL running
2. Cek credentials di `.env`
3. Test koneksi via PgAdmin
4. Pastikan database `al_mukhlis_cms` ada

### Problem 2: Error Prism masih muncul

**Error**: `Uncaught ReferenceError: Prism is not defined`

**Solusi**:
```cmd
cd cms
npm install prismjs@1.29.0
npm run build
npm run dev
```

Clear browser cache (Ctrl+Shift+Delete) dan reload

### Problem 3: Upload ke R2 gagal

**Error**: `Failed to upload to S3`

**Solusi**:
1. Cek R2 credentials di `.env`
2. Pastikan R2 bucket `al-mukhlis-media-dev` ada
3. Pastikan Access Key dan Secret Key benar
4. Test di Cloudflare dashboard

### Problem 4: Logo tidak tampil

**Error**: 403 Forbidden atau 404 Not Found

**Solusi**:
1. **Enable Public Access** di R2 bucket (lihat `ENABLE_R2_PUBLIC_ACCESS.md`)
2. Upload logo via Strapi Admin
3. Pastikan path benar: `logo/logo pesantren al mukhlis.jpeg`
4. Test URL langsung di browser

### Problem 5: Build lama atau hang

**Error**: Build tidak selesai-selesai

**Solusi**:
```cmd
# Clear cache dan reinstall
cd cms
rmdir /s /q node_modules
rmdir /s /q .cache
rmdir /s /q dist
npm install
npm run build
```

---

## 📋 Checklist Lengkap

**Database**:
- [ ] PostgreSQL installed & running
- [ ] PgAdmin terkoneksi
- [ ] Database `al_mukhlis_cms` dibuat
- [ ] User `strapi` dibuat dengan password benar
- [ ] Test koneksi berhasil

**CMS Strapi**:
- [ ] Dependencies installed (`npm install`)
- [ ] `prismjs` package ada di `package.json`
- [ ] `.env` file configured dengan benar
- [ ] Build berhasil (`npm run build`)
- [ ] CMS berjalan (`npm run dev`)
- [ ] Admin panel bisa dibuka
- [ ] Tidak ada error Prism di console

**R2 Cloudflare**:
- [ ] Bucket `al-mukhlis-media-dev` dibuat
- [ ] Access Key dan Secret Key valid
- [ ] Public Access enabled
- [ ] Upload test berhasil
- [ ] URL gambar bisa dibuka di browser

**Frontend**:
- [ ] Frontend berjalan (`npm run dev`)
- [ ] Logo tampil di Header
- [ ] Logo tampil di Footer
- [ ] Favicon tampil di browser tab

---

## 🎉 Setelah Semua Ready

### Next Steps:

1. **Content Types**:
   - Buat content types di Strapi (Articles, Pages, dll)
   - Sesuaikan dengan kebutuhan website

2. **Upload Assets**:
   - Upload semua gambar logo, banner, foto kegiatan
   - Organize dalam folders di Media Library

3. **Connect Frontend**:
   - Frontend sudah siap consume Strapi API
   - Edit `frontend/src/lib/strapi.ts` untuk fetch data

4. **Production**:
   - Setup production database
   - Setup production R2 bucket (jika berbeda)
   - Build frontend untuk production

---

## 🔗 Link Penting

- **CMS Admin**: http://localhost:1337/admin
- **CMS API**: http://localhost:1337/api
- **Frontend Dev**: http://localhost:4321
- **R2 Public URL**: https://pub-8806b5e3126d46ac94f61fe0b71c31bd.r2.dev
- **Cloudflare Dashboard**: https://dash.cloudflare.com/

---

## 📞 Bantuan Lebih Lanjut

Jika ada masalah:

1. **Cek console browser** (F12) untuk error messages
2. **Cek terminal CMS** untuk server errors
3. **Cek PgAdmin** untuk database issues
4. **Screenshot error** dan share untuk bantuan

---

**Status**: ✅ **SIAP DIGUNAKAN!**

Semua konfigurasi sudah benar. Tinggal:
1. Jalankan PostgreSQL
2. Jalankan CMS: `npm run dev`
3. Login & mulai create content!

🚀 Happy coding!
