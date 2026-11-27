# Panduan Instalasi PostgreSQL di Windows

## Download PostgreSQL 17

1. Buka browser dan kunjungi halaman download PostgreSQL:
   **https://www.enterprisedb.com/downloads/postgres-postgresql-downloads**

2. Pilih **PostgreSQL 17** untuk **Windows x86-64**

3. Download installer (ukuran sekitar 200-300 MB)

## Instalasi PostgreSQL

### Langkah 1: Jalankan Installer
- Double-click file installer yang sudah didownload
- Jika muncul UAC (User Account Control), klik **Yes**

### Langkah 2: Setup Wizard
1. **Welcome Screen** → Klik **Next**

2. **Installation Directory**
   - Default: `C:\Program Files\PostgreSQL\17`
   - Klik **Next**

3. **Select Components**
   - ☑ PostgreSQL Server
   - ☑ pgAdmin 4 (GUI management tool)
   - ☑ Stack Builder (optional)
   - ☑ Command Line Tools
   - Klik **Next**

4. **Data Directory**
   - Default: `C:\Program Files\PostgreSQL\17\data`
   - Klik **Next**

5. **Password untuk superuser (postgres)**
   - Masukkan password: `postgres` (atau password yang Anda inginkan)
   - **PENTING**: Catat password ini!
   - Klik **Next**

6. **Port**
   - Default: `5432`
   - Klik **Next**

7. **Advanced Options**
   - Locale: Default
   - Klik **Next**

8. **Pre-Installation Summary**
   - Review pilihan Anda
   - Klik **Next**

9. **Installation**
   - Tunggu proses instalasi (2-5 menit)
   - Klik **Finish**

10. **Stack Builder** (optional)
    - Jika muncul, bisa di-skip dengan klik **Cancel**

## Verifikasi Instalasi

Buka Command Prompt atau PowerShell:

```powershell
# Cek versi PostgreSQL
psql --version

# Atau cek service PostgreSQL
Get-Service postgresql-x64-17
```

## Setup Database untuk Strapi

### Opsi 1: Menggunakan pgAdmin 4 (GUI)

1. Buka **pgAdmin 4** dari Start Menu
2. Masukkan master password jika diminta
3. Expand **Servers** → **PostgreSQL 17**
4. Masukkan password `postgres` yang Anda set tadi
5. Klik kanan **Databases** → **Create** → **Database**
6. Isi:
   - Database name: `al_mukhlis_cms`
   - Owner: `postgres`
7. Klik **Save**

### Opsi 2: Menggunakan Command Line

Buka Command Prompt dan jalankan:

```cmd
# Login sebagai postgres user
psql -U postgres

# Di dalam psql prompt, jalankan:
CREATE DATABASE al_mukhlis_cms;

# Buat user strapi (optional, bisa pakai postgres user)
CREATE USER strapi WITH PASSWORD 'replace-with-a-unique-local-password';

# Berikan akses ke database
GRANT ALL PRIVILEGES ON DATABASE al_mukhlis_cms TO strapi;

# Keluar dari psql
\q
```

## Update File .env

Setelah PostgreSQL terinstall dan database dibuat, pastikan file `.env` di folder `cms/` sudah benar:

```env
# Database
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=al_mukhlis_cms
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_SSL=false
```

**ATAU** jika Anda buat user `strapi`:

```env
DATABASE_USERNAME=strapi
DATABASE_PASSWORD=replace-with-a-unique-local-password
```

## Troubleshooting

### Port 5432 sudah digunakan
```powershell
# Cek proses yang pakai port 5432
netstat -ano | findstr :5432

# Stop service PostgreSQL lama jika ada
Stop-Service postgresql-x64-17
Start-Service postgresql-x64-17
```

### Tidak bisa login ke PostgreSQL
1. Cek password yang Anda set saat instalasi
2. Reset password jika lupa:
   - Buka `C:\Program Files\PostgreSQL\17\data\pg_hba.conf`
   - Ubah `md5` menjadi `trust` pada baris `host all all 127.0.0.1/32`
   - Restart service PostgreSQL
   - Login tanpa password: `psql -U postgres`
   - Reset password: `ALTER USER postgres PASSWORD 'password_baru';`
   - Kembalikan `trust` ke `md5` di pg_hba.conf
   - Restart service lagi

### Service tidak jalan
```powershell
# Start service PostgreSQL
Start-Service postgresql-x64-17

# Atau via services.msc
# 1. Tekan Win+R
# 2. Ketik: services.msc
# 3. Cari "postgresql-x64-17"
# 4. Klik kanan → Start
```

## Next Steps

Setelah PostgreSQL terinstall:

1. ✅ PostgreSQL service berjalan
2. ✅ Database `al_mukhlis_cms` sudah dibuat
3. ✅ File `.env` di `cms/` sudah dikonfigurasi
4. 🚀 Jalankan Strapi: `cd cms && npm run develop`

---

**Catatan**: 
- PostgreSQL akan otomatis berjalan sebagai Windows Service setiap kali komputer dinyalakan
- pgAdmin 4 bisa digunakan untuk manajemen database secara visual
- Password default yang sering dipakai untuk development: `postgres` atau `admin`
