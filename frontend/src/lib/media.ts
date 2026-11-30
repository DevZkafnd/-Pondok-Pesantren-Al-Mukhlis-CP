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

const mediaByName = new Map(
  (mediaManifest as MediaManifestEntry[]).map((item) => [item.file, item]),
);
const hideHighRiskMedia =
  import.meta.env.PROD ||
  import.meta.env.PUBLIC_HIDE_HIGH_RISK_MEDIA === 'true';
const publicR2Url = import.meta.env.PUBLIC_R2_URL?.replace(/\/+$/, '');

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
  const url = publicR2Url
    ? `${publicR2Url}/${encodedKey}${extension}`
    : media.available
      ? `/media/${encodedKey}${extension}`
      : null;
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

export function getStrapiMediaUrl(media: any): string | null {
  if (!media) return null;

  if (typeof media === 'object' && media.url) {
    if (typeof media.url === 'string' && (media.url.startsWith('http://') || media.url.startsWith('https://'))) {
      return media.url;
    }
    return getStrapiUrl(media.url);
  }

  if (typeof media === 'string') {
    if (media.startsWith('http://') || media.startsWith('https://')) {
      return media;
    }
    return getStrapiUrl(media);
  }

  return null;
}

function getStrapiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = (import.meta.env.PUBLIC_STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');
  return `${baseUrl}${cleanPath}`;
}

