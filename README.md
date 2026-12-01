# Website Company Profile Pondok Pesantren Al-Mukhlis

Website informasi dan edukasi untuk Pondok Pesantren Al-Mukhlis, Panyaungan, Bandung.

## 📋 Ringkasan Proyek

Website ini terdiri dari:
- **Frontend**: Astro static build dengan Tailwind CSS, disajikan dari container frontend
- **CMS**: Strapi headless CMS dengan TypeScript
- **Database**: SQLite untuk development lokal (PostgreSQL untuk production)
- **Target Deployment**: PostgreSQL, CMS, dan frontend di VPS dengan Docker Compose

Website ini dirancang hemat resource, mobile-first, dan ringan untuk akses dengan sinyal mobile biasa.

## 🎯 Menu Utama

1. **Beranda** - Halaman utama pesantren
2. **Profil Pesantren** - Sejarah, visi misi, fasilitas
3. **Program Pendidikan** - Tahfidz, Madrasah Diniyah, Pendidikan Formal
4. **Agenda & Berita** - Pengumuman, kegiatan, berita, galeri
5. **Kontak** - Informasi kontak dan lokasi

## 🛠️ Teknologi

### Frontend
- **Astro** v5.18.2 - Static site generator
- **Tailwind CSS** v3.4.18 - Utility-first CSS framework
- **TypeScript** v5.7.3 - Type-safe JavaScript

### Backend (CMS)
- **Strapi** v5.61.1 - Headless CMS
- **PostgreSQL** 17 (database production-ready)
- **Node.js** v22.x (Active LTS)

## 📦 Prasyarat

Untuk development lokal, pastikan sudah terinstall:
- **Node.js** v22.0.0 atau lebih baru (cek dengan `node --version`)
- **npm** v6.0.0 atau lebih baru (cek dengan `npm --version`)
- **Git** (untuk version control)
- **PostgreSQL** 17 (untuk database CMS) - [Panduan Instalasi](docs/INSTALL_POSTGRESQL_WINDOWS.md)

> **Catatan**: PostgreSQL perlu di-install lokal hanya jika menjalankan CMS tanpa Docker. Deployment VPS menyediakan PostgreSQL melalui Compose.

## 🚀 Deployment VPS dengan Docker Compose

Stack Docker menjalankan PostgreSQL, Strapi CMS, frontend Astro, dan Caddy sebagai
reverse proxy HTTPS. PostgreSQL, CMS, dan frontend hanya dapat diakses dalam jaringan
internal Docker; hanya port 80/443 Caddy yang dipublikasikan.

1. Clone repository di VPS dan masuk ke folder proyek.
2. Salin `.env.example` menjadi `.env`, lalu isi password database, secret Strapi
   baru, email ACME Anda, URL publik R2, dan kredensial R2 baru yang hanya memiliki
   akses ke bucket ini. Jangan commit atau mengirim `.env`.
3. Pastikan semua object di
   `frontend/src/data/media-manifest.json` tersedia di bucket R2. Gambar frontend
   memakai domain publik `https://media.ponpesalmukhlis.id`; tidak ada salinan foto
   yang dibangun ke dalam frontend.
4. Frontend mengambil konten Strapi saat image dibangun dengan
   `PUBLIC_STRAPI_URL` (default jaringan Docker: `http://cms:1337`). Jika CMS kosong
   atau tidak dapat dijangkau selama build, konten seed di
   `docs/content-source/konten-seed.json` dipakai dan peringatan dicetak di log.
   `CMS_PUBLIC_URL` mengatur host publik media Strapi; `PUBLIC_CMS_URL` hanya perlu
   diisi dengan origin HTTPS Strapi yang dapat diakses browser jika pratinjau draft
   client-side ingin digunakan.
5. Di pengelola DNS domain, buat record `A` untuk domain situs dan subdomain CMS
   menuju IPv4 VPS. Pastikan firewall VPS/provider mengizinkan koneksi masuk TCP 80
   dan 443. Jika menambahkan record `AAAA`, pastikan IPv6 VPS benar-benar aktif.
6. Jalankan:

   ```sh
   docker compose up -d --build
   docker compose ps
   ```

7. Caddy otomatis mendapatkan dan memperbarui sertifikat HTTPS untuk `SITE_DOMAIN`
   dan `CMS_DOMAIN`; cron Certbot terpisah tidak dibutuhkan. Situs tersedia di
   `https://SITE_DOMAIN` dan dashboard CMS di `https://CMS_DOMAIN/admin`.

### Memperbarui frontend setelah `git pull`

Jalankan dari folder repository di VPS. `git pull` hanya memperbarui source code;
container frontend perlu dibangun ulang agar halaman statis dan perubahan komponen
terpasang. Build mengambil konten CMS terbaru bila CMS dapat dijangkau:

```sh
git pull --ff-only
docker compose up -d --build frontend
docker compose ps frontend
docker compose logs --tail=100 frontend
```

Jika perubahan juga menyentuh `cms/` atau `docker-compose.yml`, bangun ulang
service yang terdampak atau seluruh stack dengan `docker compose up -d --build`.
Pastikan perubahan lokal di VPS sudah disimpan sebelum melakukan `git pull`.

Buat/rotasi key R2 di Cloudflare sebelum deployment: nilai R2 yang pernah tertulis
di dokumentasi Git harus dianggap bocor, meskipun sudah dihapus dari file saat ini.
Gunakan key terbatas pada bucket yang dipakai. `R2_ENDPOINT` adalah endpoint API
account R2, sedangkan `R2_PUBLIC_URL` harus berupa domain publik/custom domain bucket
yang dapat dibaca browser.

## 🚀 Cara Menjalankan (Quick Start)

### Opsi 1: Menggunakan Script Otomatis (Mudah)

Double-click file **`START_DEV.bat`** di folder root, lalu pilih:
- Opsi 3: Jalankan CMS dan Frontend sekaligus
- Opsi 4: Setup database (jika belum dibuat)

### Opsi 2: Manual Step-by-Step

### 1. Clone Repository

```bash
# Clone ke folder lokal
git clone https://github.com/DevZkafnd/-Pondok-Pesantren-Al-Mukhlis-CP.git al-mukhlis-cp
cd al-mukhlis-cp
```

### 2. Install PostgreSQL

**PENTING**: Anda harus install PostgreSQL terlebih dahulu!

📖 **Baca panduan lengkap**: [docs/INSTALL_POSTGRESQL_WINDOWS.md](docs/INSTALL_POSTGRESQL_WINDOWS.md)

**Ringkasan**:
1. Download PostgreSQL 17 dari: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
2. Install dengan password default: `postgres`
3. Buat database: `al_mukhlis_cms`

**Atau jalankan script**:
```bash
scripts\setup-database.bat
```

### 3. Setup Environment Variables

```bash
# File .env sudah ada, pastikan konfigurasinya benar
# Jika belum ada, copy dari .env.example
copy .env.example .env
```

Edit file `cms\.env` dan pastikan kredensial PostgreSQL benar:
```env
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=al_mukhlis_cms
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
```

### 4. Install Dependencies

#### Frontend
```bash
cd frontend
npm install
```

#### CMS (Strapi)
```bash
cd ../cms
npm install
```

### 5. Jalankan CMS Strapi

```bash
# Dari folder cms/
npm run develop
```

Strapi akan berjalan di: **http://localhost:1337**

**Langkah pertama kali**:
1. Buka http://localhost:1337/admin
2. Buat akun admin pertama Anda
3. Login ke dashboard Strapi

### 6. Jalankan Frontend Astro

Di terminal baru:

```bash
# Dari folder frontend/
npm run dev
```

Frontend akan berjalan di: **http://localhost:4321**

## 📂 Struktur Folder

```
al-mukhlis-cp/
├── frontend/              # Proyek Astro (static frontend)
│   ├── src/
│   │   ├── assets/        # Gambar, font, dll
│   │   ├── components/    # Komponen Astro
│   │   ├── layouts/       # Layout templates
│   │   ├── lib/           # Helper functions, CMS client
│   │   ├── pages/         # Halaman-halaman website
│   │   └── styles/        # Global CSS, Tailwind config
│   ├── public/            # Static assets (favicon, logo, dll)
│   ├── astro.config.mjs   # Konfigurasi Astro
│   ├── tailwind.config.mjs # Konfigurasi Tailwind
│   └── package.json
├── cms/                   # Proyek Strapi (headless CMS)
│   ├── config/            # Konfigurasi database, server, dll
│   ├── src/
│   │   └── api/           # Content types, controllers, services
│   ├── database/          # Database migrations
│   ├── public/            # Static files yang di-upload
│   └── package.json
├── docs/                  # Dokumentasi proyek
│   └── design-tokens.md   # (Akan dibuat) Token desain, warna, kontras
├── docker-compose.yml     # (Opsional) PostgreSQL untuk development
├── .env                   # Environment variables (tidak di-commit)
├── .env.example           # Template environment variables
├── .gitignore             # File yang diabaikan Git
├── .nvmrc                 # Versi Node.js yang digunakan
└── README.md              # File ini
```

## 🎨 Design System

Website menggunakan palet warna yang diekstrak dari logo Pondok Pesantren Al-Mukhlis:

### Warna Utama
- **Hijau Primary**: `#2E7D32` - Warna utama brand
- **Hijau Dark**: `#1B5E20` - Untuk hover states, aksen
- **Hijau Secondary**: `#4F6B1D` - Warna sekunder
- **Emas**: `#C9A227` - Aksen untuk highlight
- **Krem**: `#F7F4E6` - Background alternatif
- **Arang**: `#1F2A1A` - Warna teks utama

Semua kombinasi warna memenuhi **WCAG AA** untuk kontras aksesibilitas.

Detail lengkap ada di `docs/design-tokens.md`.

## 🔧 Perintah Penting

### Frontend (Astro)

| Perintah | Deskripsi |
|----------|-----------|
| `npm run dev` | Jalankan development server (http://localhost:4321) |
| `npm run build` | Build untuk production |
| `npm run preview` | Preview hasil build |
| `npm run astro` | Jalankan Astro CLI |

### CMS (Strapi)

| Perintah | Deskripsi |
|----------|-----------|
| `npm run develop` | Jalankan development mode dengan auto-reload |
| `npm run start` | Jalankan production mode |
| `npm run build` | Build admin panel |
| `npm run strapi` | Jalankan Strapi CLI |

## 🐳 PostgreSQL Setup

PostgreSQL diperlukan untuk menjalankan CMS Strapi. Proyek ini menggunakan PostgreSQL lokal (native Windows installation), bukan Docker.

### Install PostgreSQL

Ikuti panduan lengkap di: **[docs/INSTALL_POSTGRESQL_WINDOWS.md](docs/INSTALL_POSTGRESQL_WINDOWS.md)**

Atau gunakan script setup:
```bash
scripts\setup-database.bat
```

### Konfigurasi Database

Pastikan file `cms\.env` sudah dikonfigurasi dengan benar:

```env
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=al_mukhlis_cms
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_SSL=false
```

## 📝 Konvensi Commit

Gunakan format [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - Fitur baru
- `fix:` - Bug fix
- `docs:` - Perubahan dokumentasi
- `style:` - Formatting, tidak mengubah kode
- `refactor:` - Refactoring kode
- `test:` - Menambah atau memperbaiki test
- `chore:` - Maintenance, dependency updates

Contoh:
```bash
git commit -m "feat: tambah halaman profil pesantren"
git commit -m "fix: perbaiki responsive menu mobile"
git commit -m "docs: update README dengan instruksi deployment"
```

## ❗ Troubleshooting

### Port bentrok (Port Already in Use)

**Frontend (port 4321):**
```bash
# Windows
netstat -ano | findstr :4321
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:4321 | xargs kill -9
```

**CMS (port 1337):**
```bash
# Windows
netstat -ano | findstr :1337
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:1337 | xargs kill -9
```

### Docker belum berjalan

```bash
# Windows: Buka Docker Desktop dari Start Menu

# Linux
sudo systemctl start docker

# Cek status
docker ps
```

### Error saat npm install

```bash
# Hapus node_modules dan package-lock.json, lalu install ulang
rm -rf node_modules package-lock.json
npm install

# Atau gunakan npm cache clean
npm cache clean --force
npm install
```

### Strapi tidak bisa connect ke database

1. Pastikan PostgreSQL sudah berjalan: `docker ps`
2. Cek kredensial di file `.env`
3. Atau gunakan SQLite: set `DATABASE_CLIENT=sqlite` di file .env

### Build Astro error

```bash
# Jalankan type checking dulu
npm run astro check

# Hapus cache Astro
rm -rf .astro

# Build ulang
npm run build
```

## 📖 Dokumentasi Tambahan

- [Astro Documentation](https://docs.astro.build/)
- [Strapi Documentation](https://docs.strapi.io/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## 🔐 Keamanan

⚠️ **PENTING**:
- Jangan pernah commit file `.env` ke Git
- Generate secrets baru untuk production (jangan pakai yang di `.env.example`)
- Gunakan password kuat untuk database dan akun Strapi admin
- Untuk production, aktifkan HTTPS

## 🚢 Deployment

Deployment production menggunakan Docker Compose pada VPS Ubuntu: Caddy sebagai
reverse proxy, frontend Astro statis, Strapi, dan PostgreSQL. Perubahan frontend
diterapkan melalui commit lalu `git pull` dan build ulang service frontend; jangan
mengedit source langsung di VPS.

## 👥 Kontributor

- Setup awal: [Nama Anda]
- Pengelola konten: Tim Pesantren Al-Mukhlis

## 📄 Lisensi

[Sesuaikan dengan lisensi yang diinginkan]

## 📞 Kontak

Untuk pertanyaan teknis terkait development, hubungi:
- Email: [email developer]

Untuk pertanyaan umum pesantren:
- Email: info@almukhlis.ac.id
- Alamat: Panyaungan, Bandung, Jawa Barat

---

**Catatan Setup Awal**: Ini adalah fase setup development lokal. Konten yang tampil saat ini adalah placeholder. Konten asli akan dikelola oleh tim pesantren melalui Strapi CMS.
