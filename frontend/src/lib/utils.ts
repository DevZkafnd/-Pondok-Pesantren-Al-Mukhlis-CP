/**
 * Utilitas bersama untuk halaman publik.
 */

import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/** Render markdown (rich text Strapi) menjadi HTML. */
export function renderMarkdown(input?: string | null): string {
  if (!input) return '';
  return marked.parse(input, { async: false }) as string;
}

const ID_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '';
  return `${d.getDate()} ${ID_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateShort(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '';
  return `${d.getDate()} ${ID_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDayName(value?: string | null): string {
  const d = parseDate(value);
  return d ? ID_DAYS[d.getDay()] : '';
}

export function dayOfMonth(value?: string | null): string {
  const d = parseDate(value);
  return d ? String(d.getDate()).padStart(2, '0') : '';
}

export function monthShort(value?: string | null): string {
  const d = parseDate(value);
  return d ? ID_MONTHS_SHORT[d.getMonth()] : '';
}

export function toIsoDate(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayIso(): string {
  return toIsoDate(new Date().toISOString());
}

/** Ubah beragam format nomor HP menjadi format internasional tanpa tanda plus (wa.me). */
export function normalizePhone(input?: string | null): string {
  if (!input) return '';
  let digits = String(input).replace(/[^\d]/g, '');
  if (digits.startsWith('620')) digits = `62${digits.slice(3)}`;
  else if (digits.startsWith('62')) digits = digits;
  else if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return digits;
}

/** Tautan WhatsApp dengan pesan awal terisi. */
export function waLink(number?: string | null, message?: string | null): string {
  const phone = normalizePhone(number);
  if (!phone) return '#';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${phone}${text}`;
}

/** Tautan bagikan (share) ke WhatsApp. */
export function waShareLink(url: string, text?: string | null): string {
  const message = text ? `${text} ${url}` : url;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** Bagikan sebuah halaman dengan URL absolut ke WhatsApp. */
export function bagikanWa(title: string, path: string): string {
  const siteUrl = import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321';
  const absoluteUrl = new URL(path, siteUrl).toString();
  return `https://wa.me/?text=${encodeURIComponent(`${title} ${absoluteUrl}`)}`;
}

/** Hapus markup markdown/HTML menjadi teks polos. */
export function plainText(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ringkasan teks dengan batas panjang. */
export function excerpt(input?: string | null, max = 160): string {
  const text = plainText(input);
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

/** Format rentang waktu (mis. "09.20–10.10"). */
export function timeRange(start?: string | null, end?: string | null): string {
  if (start && end) return `${start}–${end}`;
  return start || end || '';
}
