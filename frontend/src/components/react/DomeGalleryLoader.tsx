import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';

import type { DomeGalleryImage, DomeGalleryProps } from './DomeGallery/DomeGallery';

interface DomeGalleryLoaderProps {
  images: DomeGalleryImage[];
}

const desktopQuery = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

function resolveThumbnail(image: DomeGalleryImage): Promise<DomeGalleryImage> {
  if (typeof image === 'string' || !image.thumb) return Promise.resolve(image);

  const thumbnail = image.thumb;
  return new Promise((resolve) => {
    const probe = new window.Image();
    probe.onload = () => resolve({ ...image, src: thumbnail });
    probe.onerror = () => resolve(image);
    probe.src = thumbnail;
  });
}

export default function DomeGalleryLoader({ images }: DomeGalleryLoaderProps) {
  const [Gallery, setGallery] = useState<ComponentType<DomeGalleryProps> | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const stableImages = useMemo(() => images, [images]);
  const [tileImages, setTileImages] = useState(stableImages);

  useEffect(() => {
    const mediaQuery = window.matchMedia(desktopQuery);
    let active = true;
    let requestVersion = 0;

    const updateGallery = () => {
      const currentVersion = ++requestVersion;
      if (!mediaQuery.matches) {
        setGallery(null);
        setLoadError(null);
        setTileImages(stableImages);
        return;
      }

      setLoadError(null);
      void Promise.all(stableImages.map(resolveThumbnail)).then((resolvedImages) => {
        if (!active || currentVersion !== requestVersion || !mediaQuery.matches) return;
        setTileImages(resolvedImages);
        void import('./DomeGallery/DomeGallery').then(
          ({ default: DomeGallery }) => {
            if (active && currentVersion === requestVersion && mediaQuery.matches) {
              setGallery(() => DomeGallery);
            }
          },
          (reason: unknown) => {
            if (!active || currentVersion !== requestVersion) return;
            const error = reason instanceof Error ? reason : new Error(String(reason));
            console.error('[DomeGalleryLoader] Gagal memuat galeri interaktif.', error);
            setLoadError(error);
          },
        );
      });
    };

    updateGallery();
    mediaQuery.addEventListener('change', updateGallery);

    return () => {
      active = false;
      mediaQuery.removeEventListener('change', updateGallery);
    };
  }, [stableImages]);

  return (
    <div className="dome-gallery-loader" aria-busy={!Gallery && !loadError}>
      {loadError ? (
        <p role="alert">Galeri interaktif gagal dimuat. Muat ulang halaman untuk mencoba kembali.</p>
      ) : Gallery ? (
        <Gallery
          images={tileImages}
          fit={0.8}
          minRadius={400}
          maxVerticalRotationDeg={0}
          segments={34}
          dragDampening={2}
          grayscale={false}
          overlayBlurColor="#1B5E20"
          imageBorderRadius="24px"
          openedImageBorderRadius="32px"
          openedImageWidth="min(82vw, 640px)"
          openedImageHeight="min(62vh, 480px)"
          enlargeTransitionMs={180}
        />
      ) : (
        <p role="status">Memuat galeri interaktif...</p>
      )}
    </div>
  );
}
