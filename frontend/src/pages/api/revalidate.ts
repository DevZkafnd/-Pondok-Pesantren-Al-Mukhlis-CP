/**
 * Endpoint invalidasi cache SSR.
 *
 * Dipanggil oleh Strapi (lihat `cms/src/index.ts`) setiap kali ada konten
 * dibuat/diubah/dihapus, supaya perubahan langsung tampil di frontend tanpa
 * menunggu TTL cache. Dilindungi secret yang sama dengan pratinjau.
 */

import type { APIRoute } from 'astro';
import { clearStrapiCache } from '@/lib/strapi';

export const prerender = false;

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export const POST: APIRoute = ({ request }) => {
  const expected = process.env.REVALIDATE_SECRET || process.env.PREVIEW_SECRET;
  if (!expected) {
    return json({ ok: false, error: 'REVALIDATE_SECRET/PREVIEW_SECRET belum dikonfigurasi.' }, 503);
  }

  const provided =
    request.headers.get('x-revalidate-secret') || new URL(request.url).searchParams.get('secret');
  if (provided !== expected) {
    return json({ ok: false, error: 'Secret tidak valid.' }, 401);
  }

  clearStrapiCache();
  return json({ ok: true, clearedAt: new Date().toISOString() }, 200);
};
