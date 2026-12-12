/**
 * Utilitas bersama untuk halaman publik.
 */

import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: true });

/** Render markdown (rich text Strapi) menjadi HTML apa adanya (belum disanitasi). */
export function renderMarkdown(input?: string | null): string {
  if (!input) return '';
  return marked.parse(input, { async: false }) as string;
}

/* ------------------------------------------------------------------ */
/* Rich text Strapi -> HTML aman                                       */
/* ------------------------------------------------------------------ */

/**
 * Tag yang boleh tampil di isi konten. Tag di luar daftar ini dibuang,
 * tetapi teks di dalamnya tetap dipertahankan, supaya tidak ada markup
 * tak terduga yang ikut ter-render.
 *
 * Catatan: `img`, `figure`, `figcaption`, dan `a` SENGAJA diizinkan agar
 * gambar/tabel/tautan di dalam rich text tidak hilang (lihat laporan audit).
 */
const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small',
  'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  'span', 'div', 'sup', 'sub',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);

const ALLOWED_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'target', 'rel', 'width', 'height',
  'colspan', 'rowspan', 'loading', 'decoding', 'class',
]);

const URL_ATTRS = new Set(['href', 'src']);

/** Escape teks agar aman dipakai sebagai konten HTML. */
export function escapeHtml(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Buang kontrol/whitespace lalu cek skema URL yang berbahaya. */
function isSafeUrl(value: string): boolean {
  const compact = value.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (compact.startsWith('javascript:') || compact.startsWith('vbscript:')) return false;
  if (compact.startsWith('data:')) return /^data:image\//.test(compact);
  return true;
}

function cleanAttributes(raw: string, tag: string): string {
  let out = '';
  const seen = new Set<string>();
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    if (name.startsWith('on')) continue;            // buang event handler (onerror, onclick, ...)
    if (!ALLOWED_ATTRS.has(name)) continue;         // buang atribut lain (style, srcset, dll.)
    if (seen.has(name)) continue;
    if (URL_ATTRS.has(name) && !isSafeUrl(value)) continue;
    seen.add(name);
    out += ` ${name}="${escapeAttr(value)}"`;
  }
  if (tag === 'img') {
    if (!seen.has('loading')) out += ' loading="lazy"';
    if (!seen.has('decoding')) out += ' decoding="async"';
    if (!seen.has('alt')) out += ' alt=""';
  }
  return out;
}

/**
 * Sanitasi HTML isi konten: hanya tag berbahaya (script/style/iframe/...)
 * dan atribut berbahaya (on*, javascript:, style) yang dibuang. `img`,
 * `figure`, `a`, `table`, daftar, dan heading dipertahankan.
 */
export function sanitizeHtml(input?: string | null): string {
  if (!input) return '';
  let html = String(input).replace(/<!--[\s\S]*?-->/g, '');
  // elemen berbahaya + isinya
  html = html.replace(
    /<(script|style|iframe|object|embed|form|textarea|select|button|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi,
    '',
  );
  // tag berbahaya tanpa pasangan / void (link, meta, input, base, ...)
  html = html.replace(
    /<\/?(script|style|iframe|object|embed|form|textarea|select|input|button|link|meta|base|noscript|template|svg|math)\b[^>]*>/gi,
    '',
  );
  // normalisasi tag: hanya tag di allowlist yang dipertahankan
  html = html.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*?)(\/?)>/g,
    (_full: string, closing: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';
      if (closing) return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
      const attrs = cleanAttributes(rawAttrs || '', tag);
      if (tag === 'img' && !/\ssrc="/.test(attrs)) return '';
      return `<${tag}${attrs}>`;
    },
  );
  return html.trim();
}

/**
 * Ubah rich text Strapi (markdown; boleh menyisipkan HTML mentah) menjadi
 * HTML yang aman untuk dirender. Gambar `![](url)`, tabel, daftar, kutipan,
 * tautan, dan heading dipertahankan.
 */
export function richTextToHtml(input?: string | null): string {
  if (!input || !String(input).trim()) return '';
  return sanitizeHtml(marked.parse(String(input), { async: false }) as string);
}

/**
 * Pecah HTML konten menjadi blok-blok (paragraf/figure/daftar/tabel/heading).
 * Dipakai di tempat yang menampilkan isi per blok (mis. timeline sejarah).
 */
export function htmlBlocks(html?: string | null): string[] {
  if (!html) return [];
  const blocks = html.match(
    /<(p|figure|blockquote|ul|ol|h[1-6]|table|pre|div|img)\b[\s\S]*?<\/\1>|<img\b[^>]*>/gi,
  );
  if (blocks && blocks.length > 0) return blocks.map((block) => block.trim()).filter(Boolean);
  return [html];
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
