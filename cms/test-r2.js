/**
 * Test R2 Cloudflare Connection
 * 
 * Script untuk test apakah konfigurasi R2 sudah benar
 */

require('dotenv').config();
const https = require('https');

const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;
const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_BUCKET = process.env.R2_BUCKET;

console.log('🔍 Testing R2 Cloudflare Configuration...');
console.log('');
console.log('📋 Configuration:');
console.log(`R2_ENDPOINT: ${R2_ENDPOINT}`);
console.log(`R2_BUCKET: ${R2_BUCKET}`);
console.log(`R2_PUBLIC_URL: ${R2_PUBLIC_URL}`);
console.log('');

// Test 1: Check if public URL is accessible
console.log('Test 1: Checking R2 Public URL...');

const testUrl = `${R2_PUBLIC_URL}/logo/logo%20pesantren%20al%20mukhlis.jpeg`;
console.log(`Testing: ${testUrl}`);

https.get(testUrl, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log(`Content-Type: ${res.headers['content-type']}`);
  
  if (res.statusCode === 200) {
    console.log('✅ Logo berhasil diakses dari R2!');
    console.log('✅ R2 Public Access sudah enabled!');
  } else if (res.statusCode === 403) {
    console.log('❌ Error 403: Forbidden');
    console.log('⚠️  R2 bucket masih PRIVATE!');
    console.log('');
    console.log('💡 Solusi:');
    console.log('1. Login ke Cloudflare Dashboard');
    console.log('2. R2 → Bucket al-mukhlis-media-dev');
    console.log('3. Settings → Public Access → Enable');
    console.log('');
    console.log('Lihat file: ENABLE_R2_PUBLIC_ACCESS.md untuk panduan lengkap');
  } else if (res.statusCode === 404) {
    console.log('❌ Error 404: Not Found');
    console.log('⚠️  File logo tidak ditemukan di path tersebut');
    console.log('');
    console.log('💡 Solusi:');
    console.log('1. Cek nama file di Cloudflare Dashboard');
    console.log('2. Pastikan file ada di folder: logo/');
    console.log('3. Upload via Strapi Admin jika belum ada');
  }
  
  res.on('data', () => {
    // Consume response data
  });
  
  res.on('end', () => {
    console.log('');
    console.log('✅ Test R2 selesai!');
  });
}).on('error', (err) => {
  console.error('❌ Request failed:', err.message);
  console.log('');
  console.log('💡 Troubleshooting:');
  console.log('- Cek koneksi internet');
  console.log('- Cek apakah R2_PUBLIC_URL benar di .env');
});

// Test 2: Check environment variables
console.log('');
console.log('Test 2: Checking Environment Variables...');

const requiredVars = [
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
  'R2_ENDPOINT',
  'R2_PUBLIC_URL'
];

let allPresent = true;
requiredVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    console.log(`✅ ${varName}: ${varName.includes('SECRET') ? '****' : value}`);
  } else {
    console.log(`❌ ${varName}: MISSING`);
    allPresent = false;
  }
});

console.log('');
if (allPresent) {
  console.log('✅ Semua environment variables R2 sudah configured!');
} else {
  console.log('❌ Ada environment variables yang missing!');
  console.log('💡 Cek file .env di folder cms/');
}
