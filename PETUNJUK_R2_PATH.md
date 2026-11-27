# 🔍 Petunjuk Path File di R2

Dari screenshot Cloudflare Dashboard, saya lihat struktur folder R2 Anda adalah:

```
al-mukhlis-media-dev/
├── assset/       (folder - mungkin typo dari "asset")
└── logo/         (folder - berisi logo pesantren)
```

## 🎯 Path yang Benar

Berdasarkan struktur di atas, path file seharusnya:

### Logo Pesantren

**Jika nama file**: `logo pesantren al mukhlis.jpeg` (dengan spasi)

**URL yang benar**:
```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/logo/logo%20pesantren%20al%20mukhlis.jpeg
```

**Atau jika nama file**: `logo_pesantren_al_mukhlis.jpeg` (dengan underscore)

**URL yang benar**:
```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/logo/logo_pesantren_al_mukhlis.jpeg
```

---

## ✅ Cara Mengetahui Nama File yang Benar

### Opsi 1: Via Cloudflare Dashboard

1. Buka Cloudflare R2 → Bucket `al-mukhlis-media-dev`
2. Klik folder **logo/**
3. Lihat nama file exact (termasuk spasi atau underscore)
4. **Copy URL** dari dashboard

### Opsi 2: Test Langsung di Browser

Paste URL ini di browser (ganti `NAMA_FILE` dengan nama file yang benar):

```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/logo/NAMA_FILE.jpeg
```

Jika muncul gambar = **PATH BENAR** ✅  
Jika error 404 = **PATH SALAH** ❌

---

## 🔧 Update Kode dengan Path yang Benar

### Setelah tahu nama file exact, update file ini:

**File**: `frontend/src/lib/media.ts`

**Ganti baris ini**:
```typescript
export function getLogoUrl(): string {
  return getR2Url('logo/NAMA_FILE_YANG_BENAR.jpeg');
}
```

**Contoh**:

Jika nama file `logo pesantren al mukhlis.jpeg`:
```typescript
export function getLogoUrl(): string {
  return getR2Url('logo/logo pesantren al mukhlis.jpeg');
}
```

Jika nama file `logo_pesantren_al_mukhlis.jpeg`:
```typescript
export function getLogoUrl(): string {
  return getR2Url('logo/logo_pesantren_al_mukhlis.jpeg');
}
```

---

## 🧪 Testing

### 1. Test via HTML File

Buka file: `TEST_R2_ASSETS.html` di browser

Saya sudah update file ini dengan 2 kemungkinan path.

### 2. Test Langsung di Browser

Paste URL ini:
```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/logo/
```

Lihat list file yang ada.

### 3. Test di Frontend

Setelah update path yang benar:
```bash
# Restart frontend
cd frontend
npm run dev
```

Buka: http://localhost:4322

Logo harus muncul!

---

## 📝 Kemungkinan Masalah

### 1. Nama file pakai spasi

**Masalah**: URL dengan spasi perlu di-encode  
**Solusi**: Spasi → `%20` di URL

**Contoh**:
```
logo pesantren al mukhlis.jpeg
→
logo%20pesantren%20al%20mukhlis.jpeg
```

### 2. File di folder yang salah

**Masalah**: File di folder `assset/` bukan `logo/`  
**Solusi**: Pindah file atau update path

### 3. Bucket tidak public

**Masalah**: R2 bucket masih private  
**Solusi**: 
1. Cloudflare Dashboard → R2
2. Bucket settings
3. Enable **Public Access**

### 4. File extension salah

**Masalah**: File `.jpg` tapi di-call `.jpeg`  
**Solusi**: Pastikan extension match

---

## 🎯 Action Items UNTUK ANDA

### Step 1: Cek Nama File Exact

1. Buka Cloudflare Dashboard
2. R2 → Bucket `al-mukhlis-media-dev`
3. Klik folder **logo/**
4. **Screenshot** atau catat nama file exact

### Step 2: Test URL di Browser

Paste dan test URL (ganti NAMA_FILE):
```
https://ac89b4d2ab24492e17a0cb7ee1cdac5f.r2.cloudflarestorage.com/al-mukhlis-media-dev/logo/NAMA_FILE.jpeg
```

### Step 3: Update Kode

Setelah dapat URL yang work:

**Edit file**: `frontend/src/lib/media.ts`

**Ganti line 24**:
```typescript
export function getLogoUrl(): string {
  return getR2Url('logo/NAMA_FILE_YANG_BENAR');
}
```

### Step 4: Restart Frontend

```bash
# Stop: Ctrl+C di terminal
# Start ulang:
npm run dev
```

### Step 5: Verify

Buka http://localhost:4322 → Logo harus muncul!

---

## 💡 Tips

1. **Hindari spasi** di nama file → gunakan underscore atau dash
2. **Lowercase** lebih aman → hindari uppercase
3. **Rename file** di R2 jika perlu
4. **Copy URL** langsung dari Cloudflare Dashboard

---

**Butuh bantuan?**

Share screenshot dari:
1. Cloudflare R2 → folder logo/ (nama file yang ada)
2. Browser console (error message)
3. Atau share URL yang sudah Anda coba

Saya bisa bantu fix!
