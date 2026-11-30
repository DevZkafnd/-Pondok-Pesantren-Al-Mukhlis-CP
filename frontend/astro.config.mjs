import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import node from '@astrojs/node';

// https://astro.build/config
// output: 'server' + adapter Node => halaman dibaca saat request sehingga konten
// yang diterbitkan di CMS langsung tampil tanpa deploy ulang.
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [tailwind({ applyBaseStyles: false })],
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
