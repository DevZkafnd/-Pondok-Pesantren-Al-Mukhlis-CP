# 🚀 JALANKAN SEKARANG - 3 Langkah Mudah

PostgreSQL sudah terinstall di komputer Anda! Tinggal 3 langkah:

---

## 🔴 LANGKAH 1: Start PostgreSQL Service

PostgreSQL service belum berjalan. Ada 2 cara:

### Cara A: Pakai Script (Butuh Admin)

1. **Klik kanan** file: **`START_POSTGRESQL.bat`**
2. Pilih: **"Run as administrator"**
3. Tunggu sampai muncul: "[OK] PostgreSQL started successfully!"

### Cara B: Manual via Services

1. Tekan **Win + R**
2. Ketik: **services.msc** → Enter
3. Cari: **postgresql-x64-18** (atau postgresql-x64-17)
4. **Klik kanan** → **Start**

**Verifikasi**:
```powershell
Get-Service postgresql-x64-18
```
Status harus: **Running**

---

## 🟡 LANGKAH 2: Buat Database (1x saja)

### Cara A: Pakai pgAdmin 4 (Paling Mudah)

1. Buka **pgAdmin 4** dari Start Menu
2. Expand **Servers** → **PostgreSQL 18** (atau 17)
3. Masukkan password: **postgres** (atau yang Anda set saat install)
4. Klik kanan **Databases** → **Create** → **Database...**
5. **Database name**: `al_mukhlis_cms`
6. Klik **Save**

### Cara B: Pakai Command Line

```powershell
# Set PATH
$env:PATH += ";C:\Program Files\PostgreSQL\17\bin"

# Set password
$env:PGPASSWORD = "postgres"

# Buat database
psql -U postgres -c "CREATE DATABASE al_mukhlis_cms;"
```

---

## 🟢 LANGKAH 3: Jalankan Development Server

Double-click file: **`SETUP_DAN_JALANKAN.bat`**

Script akan:
- ✅ Cek database (sudah ada dari langkah 2)
- ✅ Install dependencies (jika perlu)
- ✅ Start CMS di terminal baru
- ✅ Start Frontend di terminal baru

**Server akan otomatis terbuka di 2 terminal terpisah!**

---

## 🌐 Akses Website

### CMS Admin Panel
**URL**: http://localhost:1337/admin

**Pertama kali**:
1. Isi form registrasi admin:
   - First name: [Nama Anda]
   - Last name: [Nama keluarga]
   - Email: [Email Anda]
   - Password: [Password kuat]
2. Klik **Let's start**
3. Login ke dashboard

### Frontend Website
**URL**: http://localhost:4321

Langsung bisa dilihat! Konten masih placeholder.

---

## 🛑 Stop Server

Tekan **Ctrl + C** di masing-masing terminal (CMS dan Frontend)

---

## ❗ Troubleshooting Cepat

### Error: "Connection refused"
**Penyebab**: PostgreSQL service belum jalan  
**Solusi**: Ulangi LANGKAH 1

### Error: "password authentication failed"
**Penyebab**: Password postgres salah  
**Solusi**: Edit `cms\.env` → ganti `DATABASE_PASSWORD`

### Error: "Port 1337 already in use"
**Penyebab**: Strapi masih jalan dari sebelumnya  
**Solusi**:
```powershell
netstat -ano | findstr :1337
taskkill /PID [nomor_PID] /F
```

### Error: "Port 4321 already in use"
**Penyebab**: Astro masih jalan  
**Solusi**: Sama seperti di atas, ganti 1337 dengan 4321

---

## 📱 Yang Akan Anda Lihat

### CMS (Port 1337)
- Dashboard Strapi
- Content Manager
- Content-Type Builder
- Media Library
- Settings

### Frontend (Port 4321)
- Halaman Beranda dengan hero section
- Header dengan menu (responsif)
- Footer dengan info kontak
- Halaman: Profil, Program, Berita, Kontak
- Halaman 404

Semua konten masih **placeholder** - akan diisi nanti via CMS!

---

## ✅ Checklist

- [ ] PostgreSQL service Running (LANGKAH 1)
- [ ] Database `al_mukhlis_cms` sudah dibuat (LANGKAH 2)
- [ ] Jalankan `SETUP_DAN_JALANKAN.bat` (LANGKAH 3)
- [ ] Buka http://localhost:1337/admin → Buat akun admin
- [ ] Buka http://localhost:4321 → Lihat website

---

**Total waktu setup: 5-10 menit** ⏱️

Jika ada masalah, lihat file **MULAI_DISINI.md** untuk troubleshooting lengkap.
