import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';

import type { DomeGalleryImage, DomeGalleryProps } from './DomeGallery/DomeGallery';

interface DomeGalleryLoaderProps {
  images: DomeGalleryImage[];
}

const desktopQuery = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

export default function DomeGalleryLoader({ images }: DomeGalleryLoaderProps) {
  const [Gallery, setGallery] = useState<ComponentType<DomeGalleryProps> | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const stableImages = useMemo(() => images, [images]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(desktopQuery);
    let active = true;
    let requestVersion = 0;

    const updateGallery = () => {
      const currentVersion = ++requestVersion;
      if (!mediaQuery.matches) {
        setGallery(null);
        setLoadError(null);
        return;
      }

      setLoadError(null);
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
    };

    updateGallery();
    mediaQuery.addEventListener('change', updateGallery);

    return () => {
      active = false;
      mediaQuery.removeEventListener('change', updateGallery);
    };
  }, []);

  return (
    <div className="dome-gallery-loader" aria-busy={!Gallery && !loadError}>
      {loadError ? (
        <p role="alert">Galeri interaktif gagal dimuat. Muat ulang halaman untuk mencoba kembali.</p>
      ) : Gallery ? (
        <Gallery
          images={stableImages}
          fit={0.8}
          minRadius={600}
          maxVerticalRotationDeg={0}
          segments={34}
          dragDampening={2}
          grayscale={false}
          overlayBlurColor="#1B5E20"
          imageBorderRadius="24px"
          openedImageBorderRadius="32px"
          openedImageWidth="640px"
          openedImageHeight="480px"
          enlargeTransitionMs={300}
        />
      ) : (
        <p role="status">Memuat galeri interaktif...</p>
      )}
    </div>
  );
}
