# Cloudflare R2 dan Docker

## Apa yang disimpan di R2

- Strapi menyimpan file yang diunggah lewat Media Library ke Cloudflare R2 jika
  `UPLOAD_PROVIDER=aws-s3` dan kredensial R2 ada di `.env`.
- Frontend menggunakan `R2_PUBLIC_URL` sebagai `PUBLIC_R2_URL` saat image Docker
  dibangun. URL media dibuat dari `object_key` dan ekstensi di
  `frontend/src/data/media-manifest.json`.
- Konten halaman saat ini tetap dibaca dari `docs/content-source/konten-seed.json`;
  frontend belum mengambil konten teks dari Strapi.

## Konfigurasi

Jika `.env` belum ada, salin `.env.example` ke `.env`; jika sudah ada, tambahkan
variabel yang belum ada tanpa menimpa konfigurasi. Lalu isi:

```env
UPLOAD_PROVIDER=aws-s3
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=...
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_REGION=auto
R2_PUBLIC_URL=https://<public-bucket-domain>
```

`R2_ENDPOINT` adalah endpoint S3 API untuk upload. `R2_PUBLIC_URL` adalah domain
publik bucket yang dipakai browser. Buat key dengan izin baca/tulis terbatas pada
bucket ini dan rotasi key lama yang pernah masuk ke dokumentasi Git.

Pastikan setiap object di manifest sudah ada di bucket sebelum menjalankan
`docker compose up -d --build`; build frontend tidak mengunggah aset. Upload CMS
setelah deployment langsung menggunakan R2.

## Domain dan HTTPS

Compose menjalankan Caddy sebagai reverse proxy. Atur `SITE_DOMAIN`,
`CMS_DOMAIN`, `PUBLIC_SITE_URL`, `CMS_PUBLIC_URL`, dan `ACME_EMAIL` di `.env`.
Buat DNS A record kedua domain ke alamat IPv4 VPS, lalu buka TCP 80/443 di firewall
VPS dan provider. Caddy meminta serta memperbarui sertifikat otomatis; cron job
Certbot terpisah tidak diperlukan. Dashboard CMS tersedia di
`https://<CMS_DOMAIN>/admin`.
