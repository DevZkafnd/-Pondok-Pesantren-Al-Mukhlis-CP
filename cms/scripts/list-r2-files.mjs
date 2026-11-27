#!/usr/bin/env node
/**
 * List All R2 Files
 * 
 * Script untuk list semua file yang ada di R2 bucket
 */

import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3';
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

const s3 = new S3Client({
  region: cfg.region,
  endpoint: cfg.endpoint,
  credentials: {
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
  },
  forcePathStyle: true,
});

async function listAllFiles() {
  try {
    console.log('\n=== List Semua File di R2 ===\n');
    
    let continuationToken = null;
    let totalFiles = 0;
    const filesByFolder = {};
    
    do {
      const command = new ListObjectsV2Command({
        Bucket: cfg.bucket,
        MaxKeys: 1000,
        ContinuationToken: continuationToken,
      });
      
      const result = await s3.send(command);
      
      if (result.Contents) {
        for (const obj of result.Contents) {
          totalFiles++;
          const folder = obj.Key.includes('/') ? obj.Key.split('/')[0] : 'root';
          
          if (!filesByFolder[folder]) {
            filesByFolder[folder] = [];
          }
          
          filesByFolder[folder].push({
            key: obj.Key,
            size: obj.Size,
            modified: obj.LastModified,
          });
        }
      }
      
      continuationToken = result.NextContinuationToken;
    } while (continuationToken);
    
    console.log(`Total file: ${totalFiles}\n`);
    
    // Group by folder
    for (const [folder, files] of Object.entries(filesByFolder).sort()) {
      console.log(`📁 ${folder}/ (${files.length} files)`);
      
      for (const file of files.sort((a, b) => a.key.localeCompare(b.key))) {
        const sizeKB = ((file.size || 0) / 1024).toFixed(2);
        const url = `${cfg.publicUrl}/${file.key}`;
        console.log(`   - ${file.key} (${sizeKB} KB)`);
        
        // Show URL for important files
        if (file.key.includes('banner') || file.key.includes('poster') || file.key.includes('logo')) {
          console.log(`     URL: ${url}`);
        }
      }
      console.log('');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

listAllFiles();
