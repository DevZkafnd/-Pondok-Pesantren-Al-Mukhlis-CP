# 🚀 CARA MENJALANKAN CMS - CEPAT!

## ✅ Yang Sudah Diperbaiki

1. ✅ **Error "Prism is not defined"** → FIXED!
2. ✅ **Database PostgreSQL** → Sudah dikonfigurasi
3. ✅ **R2 Cloudflare Storage** → Sudah dikonfigurasi
4. ✅ **Logo & Assets** → Siap pakai

---

## 🎯 LANGKAH SINGKAT

### 1️⃣ Pastikan PostgreSQL Running

**Cara cek**:
- Buka **PgAdmin**
- Connect ke server
- Pastikan database `al_mukhlis_cms` ada

**Jika belum ada database**:
1. PgAdmin → Databases → Right click → Create → Database
2. Name: `al_mukhlis_cms`
3. Save

### 2️⃣ Test Setup (Optional tapi Recommended)

**Double-click file**: `TEST_ALL_SETUP.cmd`

Atau manual:
```cmd
cd cms
node test-db.js
node test-r2.js
```

Expected:
- ✅ Database connection OK
- ✅ R2 connection OK

### 3️⃣ Start CMS

**Double-click file**: `START_CMS.cmd`

Atau manual:
```cmd
cd cms
npm run dev
```

**Tunggu sampai muncul**:
```
⚡ Server started on http://localhost:1337
✨ Admin panel: http://localhost:1337/admin
```

### 4️⃣ Buka Admin Panel

**Buka browser**: http://localhost:1337/admin

**Pertama kali**:
- Create admin user
- Email: admin@example.com
- Password: (password kuat, minimal 8 karakter)
- Click "Let's Start"

**Sudah punya admin**:
- Login dengan email & password

### 5️⃣ Upload Logo (Optional)

1. Login ke Admin
2. **Media Library** → Click Upload
3. Upload file: `logo pesantren al mukhlis.jpeg`
4. Done!

---

## 🧪 Test Logo Tampil

**Buka file di browser**: `TEST_LOGO_R2.html`

Expected:
- ✅ Logo tampil dengan border hijau
- ✅ Status: "SUCCESS!"

**Jika gagal**:
- Logo belum diupload ke R2
- Upload via Strapi Admin (langkah 5 di atas)

---

## 📋 Troubleshooting Cepat

### ❌ CMS tidak bisa start

**Error**: `Cannot connect to database`

**Solusi**:
1. Pastikan PostgreSQL running (buka PgAdmin)
2. Run test: `cd cms && node test-db.js`
3. Lihat error message
4. Fix sesuai instruksi di error

### ❌ Error Prism masih muncul

**Solusi**:
```cmd
cd cms
npm install
npm run build
npm run dev
```

Clear browser cache (Ctrl+Shift+Delete)

### ❌ Logo tidak tampil

**Solusi**:
1. Enable Public Access di R2 bucket
2. Lihat file: `ENABLE_R2_PUBLIC_ACCESS.md`
3. Upload logo via Strapi Admin

---

## 📞 Butuh Bantuan Lengkap?

**Baca file**:
- `README_CMS.md` - Quick start guide
- `SETUP_CMS_COMPLETE.md` - Panduan lengkap
- `FINAL_FIX_CMS.md` - Summary semua fix
- `TEST_DATABASE_CONNECTION.md` - Setup database

---

## 🎉 SELESAI!

Jika CMS sudah running:
- ✅ Admin panel bisa dibuka
- ✅ Tidak ada error di console
- ✅ Siap create content!

**Next**:
1. Create content types (Article, Page, dll)
2. Upload assets (gambar, logo, dll)
3. Add content
4. Connect ke frontend

---

**Happy coding! 🚀**

CMS Al-Mukhlis siap digunakan!
