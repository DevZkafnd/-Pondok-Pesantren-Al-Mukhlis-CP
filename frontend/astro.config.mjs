import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import react from '@astrojs/react';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  // SSR: setiap request dirender dari data CMS terbaru sehingga konten yang
  // di-publish di Strapi langsung tampil di frontend (tanpa rebuild).
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [tailwind({ applyBaseStyles: false }), react()],
  site: process.env.PUBLIC_SITE_URL || 'https://ponpesalmukhlis.id',
  // Prefetch halaman saat tautan di-hover/dilihat, supaya perpindahan halaman
  // dari navbar terasa instan (dipakai bersama <ClientRouter /> di BaseLayout).
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  },
  build: {
    assets: '_assets'
  }
});