# 🚀 MULAI DI SINI - Setup Lokal Website Al-Mukhlis

## ✅ Checklist Setup

### 1️⃣ Install PostgreSQL (WAJIB)

PostgreSQL belum terinstall di komputer Anda. Anda harus install terlebih dahulu:

**📖 Baca panduan lengkap**: [docs/INSTALL_POSTGRESQL_WINDOWS.md](docs/INSTALL_POSTGRESQL_WINDOWS.md)

**Ringkasan Cepat**:
1. Download PostgreSQL 17 dari: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
2. Pilih **Windows x86-64** version 17
3. Install dengan wizard (5-10 menit)
4. Set password untuk user `postgres`: gunakan `postgres` untuk development
5. Port: `5432` (default)

**Setelah install, verifikasi**:
```powershell
psql --version
```

Jika berhasil, Anda akan lihat: `psql (PostgreSQL) 17.x`

---

### 2️⃣ Buat Database

Setelah PostgreSQL terinstall, buat database untuk CMS:

**Opsi A: Otomatis (Mudah)**
```cmd
scripts\setup-database.bat
```

**Opsi B: Manual via pgAdmin**
1. Buka **pgAdmin 4** dari Start Menu
2. Connect ke PostgreSQL 17
3. Klik kanan **Databases** → **Create** → **Database**
4. Name: `al_mukhlis_cms`
5. Click **Save**

**Opsi C: Manual via Command Line**
```cmd
psql -U postgres
CREATE DATABASE al_mukhlis_cms;
\q
```

---

### 3️⃣ Cek Konfigurasi Environment

File `.env` sudah ada di root dan di folder `cms/`.

Pastikan `cms\.env` berisi konfigurasi PostgreSQL yang benar:

```env
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=al_mukhlis_cms
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_SSL=false
```

**⚠️ Ganti `DATABASE_PASSWORD` sesuai password yang Anda set saat install PostgreSQL!**

---

### 4️⃣ Install Dependencies

Dependencies sudah terinstall, tapi jika perlu install ulang:

```bash
# Frontend
cd frontend
npm install

# CMS
cd ../cms
npm install
```

---

### 5️⃣ Jalankan Server Development

**Opsi A: Otomatis (Paling Mudah)**

Double-click file: **`START_DEV.bat`**

Pilih opsi 3 untuk menjalankan CMS dan Frontend sekaligus.

**Opsi B: Manual**

Terminal 1 - CMS (Strapi):
```bash
cd cms
npm run develop
```

Terminal 2 - Frontend (Astro):
```bash
cd frontend
npm run dev
```

---

## 🌐 Akses Website

Setelah server berjalan:

- **CMS Admin Panel**: http://localhost:1337/admin
  - Pertama kali: Buat akun admin baru
  - Email: [email Anda]
  - Password: [password Anda]
  
- **Frontend Website**: http://localhost:4321
  - Langsung bisa dilihat
  - Konten masih placeholder

---

## 🐛 Troubleshooting

### PostgreSQL tidak terdeteksi
```
[ERROR] PostgreSQL tidak terdeteksi!
```
**Solusi**: Install PostgreSQL dulu (lihat langkah 1)

---

### Password PostgreSQL salah
```
password authentication failed for user "postgres"
```
**Solusi**: Update file `cms\.env` dengan password yang benar

---

### Port 5432 sudah digunakan
```
port 5432 failed: Connection refused
```
**Solusi**: 
```powershell
# Cek service PostgreSQL
Get-Service postgresql-x64-17

# Start service jika stopped
Start-Service postgresql-x64-17
```

---

### Port 1337 atau 4321 bentrok
**Solusi**:
```powershell
# Cek port yang digunakan
netstat -ano | findstr :1337
netstat -ano | findstr :4321

# Kill process
taskkill /PID [PID_NUMBER] /F
```

---

## 📚 Dokumentasi Lengkap

- [README.md](README.md) - Dokumentasi lengkap proyek
- [docs/INSTALL_POSTGRESQL_WINDOWS.md](docs/INSTALL_POSTGRESQL_WINDOWS.md) - Panduan install PostgreSQL
- [docs/design-tokens.md](docs/design-tokens.md) - Design system dan warna
- [SETUP_REPORT.md](SETUP_REPORT.md) - Laporan setup yang sudah dikerjakan

---

## ✨ Status Saat Ini

✅ Node.js v22.12.0 - Terinstall  
✅ npm v10.9.0 - Terinstall  
✅ Frontend dependencies - Terinstall  
✅ CMS dependencies - Terinstall  
✅ Git repository - Ready  
✅ Environment files - Ready  
⏳ **PostgreSQL - PERLU DIINSTALL**  
⏳ **Database al_mukhlis_cms - PERLU DIBUAT**  

---

## 🎯 Langkah Selanjutnya

1. **Install PostgreSQL** (jika belum)
2. **Buat database** `al_mukhlis_cms`
3. **Jalankan** `START_DEV.bat`
4. **Buka browser** → http://localhost:1337/admin
5. **Buat akun admin** Strapi
6. **Mulai development!** 🚀

---

**Butuh bantuan?** Baca dokumentasi di folder `docs/` atau lihat README.md
