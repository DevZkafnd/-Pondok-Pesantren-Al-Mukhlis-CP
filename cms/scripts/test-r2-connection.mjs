#!/usr/bin/env node
/**
 * Test R2 Connection
 * 
 * Script untuk test koneksi ke R2 Cloudflare dan verifikasi file yang ada
 */

import { S3Client, ListObjectsV2Command, HeadObjectCommand } from '@aws-sdk/client-s3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CMS_ROOT = path.resolve(__dirname, '..');

// Load environment variables
try {
  process.loadEnvFile(path.join(CMS_ROOT, '.env'));
} catch {
  console.warn('⚠️  Tidak bisa load .env file');
}

const cfg = {
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  bucket: process.env.R2_BUCKET,
  endpoint: process.env.R2_ENDPOINT,
  region: process.env.R2_REGION || 'auto',
  publicUrl: (process.env.R2_PUBLIC_URL || '').replace(/\/+$/, ''),
};

console.log('\n=== Test Koneksi R2 Cloudflare ===\n');
console.log('Konfigurasi:');
console.log(`  Bucket      : ${cfg.bucket}`);
console.log(`  Endpoint    : ${cfg.endpoint}`);
console.log(`  Region      : ${cfg.region}`);
console.log(`  Public URL  : ${cfg.publicUrl}`);
console.log(`  Access Key  : ${cfg.accessKeyId?.substring(0, 10)}...`);
console.log('');

const s3 = new S3Client({
  region: cfg.region,
  endpoint: cfg.endpoint,
  credentials: {
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
  },
  forcePathStyle: true,
});

async function testConnection() {
  try {
    console.log('🔍 Mengecek koneksi ke R2...');
    
    // List objects di bucket
    const listCommand = new ListObjectsV2Command({
      Bucket: cfg.bucket,
      MaxKeys: 20,
    });
    
    const listResult = await s3.send(listCommand);
    
    console.log(`✅ Koneksi berhasil!`);
    console.log(`📦 Total objek di bucket: ${listResult.KeyCount || 0}`);
    console.log('');
    
    if (listResult.Contents && listResult.Contents.length > 0) {
      console.log('📁 Sample file yang ada di R2:');
      
      for (const obj of listResult.Contents.slice(0, 10)) {
        const sizeKB = ((obj.Size || 0) / 1024).toFixed(2);
        console.log(`  - ${obj.Key} (${sizeKB} KB)`);
        
        // Test akses public untuk beberapa file
        if (obj.Key && (obj.Key.includes('banner') || obj.Key.includes('poster') || obj.Key.includes('logo'))) {
          const publicUrl = `${cfg.publicUrl}/${obj.Key}`;
          console.log(`    URL: ${publicUrl}`);
        }
      }
      console.log('');
      
      // Test head object untuk file pertama
      const firstKey = listResult.Contents[0].Key;
      if (firstKey) {
        console.log(`🔍 Test HEAD request untuk: ${firstKey}`);
        try {
          const headCommand = new HeadObjectCommand({
            Bucket: cfg.bucket,
            Key: firstKey,
          });
          const headResult = await s3.send(headCommand);
          console.log(`  ✅ ContentType: ${headResult.ContentType}`);
          console.log(`  ✅ ContentLength: ${headResult.ContentLength} bytes`);
          console.log(`  ✅ CacheControl: ${headResult.CacheControl || 'tidak ada'}`);
          console.log(`  ✅ ETag: ${headResult.ETag}`);
        } catch (err) {
          console.error(`  ❌ HEAD request gagal: ${err.message}`);
        }
      }
    } else {
      console.log('⚠️  Bucket kosong atau tidak ada objek');
    }
    
    console.log('');
    console.log('=== Test Public Access ===');
    console.log('Coba akses URL berikut di browser:');
    
    const testUrls = [
      'banner/banner-beranda.webp',
      'poster/poster-ppdb.webp',
      'logo/logo%20pesantren%20al%20mukhlis.jpeg',
    ];
    
    for (const key of testUrls) {
      console.log(`  ${cfg.publicUrl}/${key}`);
    }
    
    console.log('');
    console.log('Jika URL di atas bisa dibuka di browser, berarti R2 public access sudah benar.');
    console.log('Jika tidak bisa, cek setting public access di Cloudflare R2 dashboard.');
    
  } catch (error) {
    console.error('❌ Koneksi gagal!');
    console.error(`Error: ${error.message}`);
    
    if (error.name === 'NoSuchBucket') {
      console.error('\n💡 Bucket tidak ditemukan. Pastikan nama bucket benar.');
    } else if (error.name === 'InvalidAccessKeyId') {
      console.error('\n💡 Access Key ID tidak valid. Periksa credential di .env');
    } else if (error.name === 'SignatureDoesNotMatch') {
      console.error('\n💡 Secret Access Key tidak valid. Periksa credential di .env');
    }
    
    process.exit(1);
  }
}

testConnection();
