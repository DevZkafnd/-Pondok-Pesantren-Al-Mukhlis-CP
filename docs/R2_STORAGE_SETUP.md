# Cloudflare R2 Storage Setup

> Panduan ini untuk aktivasi R2 nanti. Development saat ini memakai penyimpanan
> lokal; lihat [LOCAL_MEDIA_SETUP.md](./LOCAL_MEDIA_SETUP.md). R2 baru aktif jika
> `UPLOAD_PROVIDER=aws-s3`.

## Status: Siap diaktifkan

Cloudflare R2 dapat diaktifkan untuk menyimpan media dari CMS Strapi.

---

## 🔐 Credentials

Simpan kredensial hanya di `cms/.env` atau secret manager deployment. Jangan
menulis nilai kredensial di dokumentasi, commit, atau frontend:

```env
R2_ACCESS_KEY_ID=<set-in-cms-env>
R2_SECRET_ACCESS_KEY=<set-in-cms-env>
R2_BUCKET=<your-bucket-name>
R2_ENDPOINT=<your-account-r2-endpoint>
R2_REGION=auto
```

Jika kredensial pernah masuk ke dokumentasi atau Git, anggap sudah terekspos:
cabut/ganti di Cloudflare dan perbarui secret deployment.

---

## 📦 Bucket Information

- **Bucket Name**: `al-mukhlis-media-dev`
- **Endpoint**: `https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com`
- **Region**: `auto` (global)
- **Protocol**: S3-compatible API

---

## 🎯 Cara Kerja

### Upload via Strapi CMS

1. Login ke Strapi Admin: http://localhost:1337/admin
2. Buka **Media Library** dari menu kiri
3. Klik **Add new assets** atau drag & drop file
4. File akan otomatis di-upload ke R2 bucket
5. URL akan tersimpan dan bisa diakses dari frontend

### Upload Otomatis

Setiap kali Anda upload file via Strapi:
- ✅ File di-upload ke Cloudflare R2 (bukan local storage)
- ✅ URL file tersimpan di database
- ✅ Frontend bisa mengakses file via R2 URL
- ✅ File aman dan scalable

---

## 📁 Struktur File di R2

File yang di-upload via Strapi akan tersimpan dengan struktur:

```
al-mukhlis-media-dev/
├── uploads/
│   ├── thumbnail_logo_xxxxx.png
│   ├── logo_pesantren_xxxxx.jpeg
│   ├── banner_hero_xxxxx.jpg
│   └── ...
```

---

## 🌐 Akses Public URL

File yang di-upload bisa diakses melalui:

```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/uploads/nama-file.jpg
```

### Custom Domain (Opsional - Untuk Production)

Anda bisa setup custom domain untuk URL yang lebih friendly:

**Sebelum**:
```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/uploads/logo.png
```

**Sesudah** (dengan custom domain):
```
https://media.almukhlis.id/uploads/logo.png
```

Cara setup:
1. Login ke Cloudflare Dashboard
2. Buka R2 → Bucket `al-mukhlis-media-dev`
3. Tab **Settings** → **Custom Domains**
4. Add domain: `media.almukhlis.id`
5. Update `R2_PUBLIC_URL` di `.env` ke domain custom

---

## 🔧 Konfigurasi (Sudah Dikerjakan)

### 1. Install Provider

```bash
npm install @strapi/provider-upload-aws-s3
```

### 2. Config File: `cms/config/plugins.ts`

```typescript
upload: {
  config: {
    provider: 'aws-s3',
    providerOptions: {
      accessKeyId: env('R2_ACCESS_KEY_ID'),
      secretAccessKey: env('R2_SECRET_ACCESS_KEY'),
      region: env('R2_REGION', 'auto'),
      endpoint: env('R2_ENDPOINT'),
      params: {
        Bucket: env('R2_BUCKET'),
      },
      baseUrl: env('R2_PUBLIC_URL'),
    },
  },
}
```

### 3. Environment Variables: `cms/.env`

Sudah dikonfigurasi dengan credentials Anda.

---

## ✅ Testing R2 Connection

### 1. Jalankan Strapi

```bash
cd cms
npm run develop
```

### 2. Login ke Admin Panel

http://localhost:1337/admin

### 3. Upload Test File

1. Buka **Media Library**
2. Upload satu gambar test
3. Cek di Cloudflare Dashboard → R2 → `al-mukhlis-media-dev`
4. File harus muncul di bucket

### 4. Verifikasi URL

Klik file yang di-upload di Media Library, copy URL, paste di browser.
Harus bisa diakses.

---

## 📊 Storage Limits & Pricing

**Cloudflare R2 Free Tier**:
- Storage: 10 GB gratis per bulan
- Class A Operations: 1 juta request/bulan
- Class B Operations: 10 juta request/bulan
- Egress: GRATIS (tidak ada biaya bandwidth keluar)

**Untuk website pesantren**: Free tier lebih dari cukup!

---

## 🛡️ Security & Best Practices

### ✅ Yang Sudah Dilakukan

1. **Credentials di .env**: Tidak di-commit ke Git
2. **S3-compatible API**: Standard dan secure
3. **File type validation**: Hanya file yang diizinkan bisa di-upload
4. **Denied types**: Executable files (.exe, .sh, dll) diblokir

### 🔒 Rekomendasi Production

1. **Gunakan custom domain** untuk R2 (lebih professional)
2. **Setup CORS** jika website domain berbeda dengan R2 domain
3. **Enable versioning** di R2 bucket untuk backup
4. **Monitor usage** via Cloudflare Dashboard
5. **Rotate credentials** secara berkala

---

## 🔄 Migration dari Local Storage

Jika sebelumnya ada file di local storage (`cms/public/uploads`):

### 1. Export File dari Local

```bash
# Dari folder cms/
cp -r public/uploads/* ../r2-migration/
```

### 2. Upload ke R2 via Strapi

1. Login Strapi Admin
2. Upload semua file manual via Media Library

ATAU via rclone/AWS CLI (advanced).

---

## 🐛 Troubleshooting

### Error: "Access Denied"
**Penyebab**: Credentials salah  
**Solusi**: Cek `R2_ACCESS_KEY_ID` dan `R2_SECRET_ACCESS_KEY` di `.env`

### Error: "Bucket not found"
**Penyebab**: Bucket name salah atau belum dibuat  
**Solusi**: Cek bucket name di Cloudflare Dashboard

### File tidak bisa diakses public
**Penyebab**: Bucket privacy settings  
**Solusi**: 
1. Cloudflare Dashboard → R2 → Bucket
2. Settings → Public access: Allow

### Upload lambat
**Penyebab**: Koneksi internet atau ukuran file besar  
**Solusi**: Compress gambar sebelum upload (gunakan TinyPNG, dll)

---

## 📚 Resources

- [Cloudflare R2 Docs](https://developers.cloudflare.com/r2/)
- [Strapi AWS S3 Provider](https://market.strapi.io/providers/@strapi-provider-upload-aws-s3)
- [S3 API Documentation](https://docs.aws.amazon.com/AmazonS3/latest/API/Welcome.html)

---

## 🎉 Next Steps

1. ✅ R2 sudah dikonfigurasi
2. ⏭️ Jalankan Strapi: `npm run develop`
3. ⏭️ Upload logo pesantren via Media Library
4. ⏭️ Test akses URL di browser
5. ⏭️ Gunakan URL dari R2 di frontend

---

**Status**: ✅ READY TO USE  
**Last Updated**: 13 November 2026  
**Configured By**: Kiro AI Assistant
