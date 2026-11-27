# Konten dan media lokal

## Development lokal

- Halaman publik membaca konten dari `docs/content-source/konten-seed.json`; frontend tidak memerlukan CMS atau R2 untuk menampilkan konten tersebut.
- `frontend/.env` mengatur `PUBLIC_CONTENT_SOURCE=local` dan `LOCAL_MEDIA_DIR` ke folder `D:\projekan\cp pesantren\aset-terpilih`.
- Saat `npm run dev`, skrip menyinkronkan media terpilih ke `frontend/public/media`, lalu memeriksa slug, referensi gambar, dan tanggal relatif.
- Manifest publik ada di `frontend/src/data/media-manifest.json`; halaman menggunakan metadata alt, dimensi, dan izin gambar dari manifest.
- `frontend/public/media` adalah keluaran lokal yang diabaikan Git. Jangan stage atau commit folder ini, file foto, atau `.env`.
- `npm run content:check` dan `npm run check:links` dapat dijalankan untuk memeriksa konten serta rute.

## Privasi foto

- Foto berisiko izin tinggi dapat tampil pada development lokal sesuai `PUBLIC_HIDE_HIGH_RISK_MEDIA` di `.env`.
- Contoh konfigurasi publik mengatur `PUBLIC_HIDE_HIGH_RISK_MEDIA=true`.
- Build produksi selalu menyembunyikan foto berisiko tinggi dari halaman dan tidak menyalinnya ke folder publik. Foto yang disembunyikan tampil sebagai placeholder, bukan tautan gambar langsung.
- Verifikasi dan dapatkan persetujuan sebelum mengubah klasifikasi risiko foto.

## Hubungan dengan CMS

- Aset yang dipilih di `aset-terpilih` adalah file statis dan tidak muncul otomatis di Media Library CMS.
- Upload baru melalui CMS tetap dapat dikelola di Media Library; PostgreSQL menyimpan metadata dan relasi, sedangkan file upload lokal tersimpan di disk.
- Konten lokal situs tidak bergantung pada CMS. Integrasi CMS/R2 dapat ditambahkan kemudian tanpa mengubah sumber konten lokal sekarang.
