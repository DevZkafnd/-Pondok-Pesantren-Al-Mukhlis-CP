import mediaManifest from '@/data/media-manifest.json';

export interface MediaAsset {
  url: string | null;
  alt: string;
  width: number | null;
  height: number | null;
  risiko_izin: string;
}

interface MediaManifestEntry {
  object_key: string;
  file: string;
  alt_text: string;
  risiko_izin: string;
  lebar: number | null;
  tinggi: number | null;
  available: boolean;
}

interface StrapiMediaReference {
  name?: string | null;
  url?: string | null;
  formats?: {
    small?: { url?: string | null } | null;
  } | null;
}

const mediaByName = new Map(
  (mediaManifest as MediaManifestEntry[]).map((item) => [item.file, item]),
);
const hideHighRiskMedia =
  import.meta.env.PROD ||
  import.meta.env.PUBLIC_HIDE_HIGH_RISK_MEDIA === 'true';
const publicR2Url = (import.meta.env.PUBLIC_R2_URL || 'https://media.ponpesalmukhlis.id').replace(/\/+$/, '');

export function getMedia(fileName: string | null | undefined): MediaAsset {
  const media = fileName ? mediaByName.get(fileName) : undefined;
  if (!media) {
    return {
      url: null,
      alt: fileName ? `Foto belum tersedia: ${fileName}` : 'Foto belum tersedia',
      width: null,
      height: null,
      risiko_izin: 'unknown',
    };
  }

  const hidden = hideHighRiskMedia && media.risiko_izin === 'tinggi';
  const extension = media.file.slice(media.file.lastIndexOf('.'));
  const encodedKey = media.object_key.split('/').map(encodeURIComponent).join('/');
  const url = `${publicR2Url}/${encodedKey}${extension}`;
  return {
    url: !hidden ? url : null,
    alt: media.alt_text,
    width: media.lebar,
    height: media.tinggi,
    risiko_izin: media.risiko_izin,
  };
}

export function getLocalAssetUrl(path: string | null | undefined): string {
  if (!path) return '';
  return getMedia(path.split('/').pop()).url ?? '';
}

/** Logo bawaan frontend, disimpan di `frontend/public/logo.jpeg`. */
export function getLogoUrl(): string {
  return '/logo.jpeg';
}

export function getLogoUrlBySize(size: 64 | 128 | 256 | 512 = 128): string {
  void size;
  return getLogoUrl();
}

export function getFaviconUrl(): string {
  return getLogoUrl();
}

export function getIconUrl(size: 192 | 512 = 192): string {
  return getLogoUrl();
}

/** Basis URL publik untuk berkas media Strapi (tanpa slash akhir). */
function publicMediaBase(): string {
  return (import.meta.env.CMS_PUBLIC_URL || publicR2Url).replace(/\/+$/, '');
}

/** Host internal/di-larang yang tidak boleh muncul di HTML. */
const INTERNAL_HOSTS = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|cms|host\.docker\.internal)$/i;

function absolutizeMediaUrl(value: string, base: string): string {
  const url = value.trim();
  if (!url) return url;
  // skema yang tidak perlu diubah
  if (/^(mailto:|tel:|#|data:image\/)/i.test(url)) return url;

  if (/^(https?:)?\/\//i.test(url)) {
    try {
      const parsed = new URL(url, 'https://placeholder.invalid');
      const host = parsed.hostname.toLowerCase();
      const isInternal =
        INTERNAL_HOSTS.test(host) || parsed.port === '1337' || /\.r2\.dev$/i.test(host);
      if (!isInternal) return parsed.toString();
      return new URL(parsed.pathname + parsed.search, `${base}/`).toString();
    } catch {
      return url;
    }
  }

  if (url.startsWith('/')) return new URL(url, `${base}/`).toString();
  return url;
}

/**
 * Ubah URL media di dalam HTML konten agar selalu absolut & publik.
 * - `/uploads/...` (relatif) -> `<CMS_PUBLIC_URL>/uploads/...`
 * - `http://cms:1337/...`, `http://localhost:1337/...`, `*.r2.dev/...`
 *   -> host publik (`CMS_PUBLIC_URL` atau `PUBLIC_R2_URL`).
 *
 * Catatan: gambar di dalam isi konten TIDAK terkena kebijakan
 * `risiko_izin === 'tinggi'` (kebijakan itu hanya untuk media manifest).
 */
export function rewriteContentMediaUrls(html?: string | null): string {
  if (!html) return '';
  const base = publicMediaBase();
  return String(html).replace(
    /(\s(?:src|href|poster|data-src)\s*=\s*)("([^"]*)"|'([^']*)')/gi,
    (_full, prefix: string, _quoted: string, dq: string | undefined, sq: string | undefined) => {
      const value = dq ?? sq ?? '';
      const rewritten = absolutizeMediaUrl(value, base);
      const quote = dq !== undefined ? '"' : "'";
      return `${prefix}${quote}${rewritten}${quote}`;
    },
  );
}

export function getStrapiMediaUrl(media: StrapiMediaReference | string | null | undefined): string | null {
  if (!media) return null;

  const mediaUrl = typeof media === 'string'
    ? media
    : media.formats?.small?.url || media.url;
  if (!mediaUrl || (!/^(?:https?:)?\/\//i.test(mediaUrl) && !mediaUrl.startsWith('/'))) return null;

  const publicBase = (import.meta.env.CMS_PUBLIC_URL || publicR2Url).replace(/\/+$/, '');
  try {
    const parsedUrl = new URL(mediaUrl, `${publicBase}/`);
    const urlFileName = decodeURIComponent(parsedUrl.pathname.split('/').pop() || '');
    const manifestEntry = mediaByName.get(urlFileName)
      || (typeof media === 'string' || !media.name ? undefined : mediaByName.get(media.name));
    if (manifestEntry?.risiko_izin === 'tinggi' && hideHighRiskMedia) return null;
    if (manifestEntry) return getMedia(manifestEntry.file).url;
    return new URL(parsedUrl.pathname, `${publicBase}/`).toString();
  } catch (error) {
    console.warn(`[media] URL media Strapi tidak valid: ${String(error)}`);
    return null;
  }
}

