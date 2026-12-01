import { useEffect, useRef, useState } from 'react';

import CircularCarousel, { type CircularCarouselItem } from './CircularCarousel/CircularCarousel';
import './ActivityCarousel.css';

interface ActivityCarouselProps {
  items: CircularCarouselItem[];
}

export default function ActivityCarousel({ items }: ActivityCarouselProps) {
  const [isMobile, setIsMobile] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const breakpoint = window.matchMedia('(min-width: 768px)');
    const updateViewport = () => setIsMobile(!breakpoint.matches);

    updateViewport();
    breakpoint.addEventListener('change', updateViewport);

    return () => breakpoint.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    const carousel = frameRef.current?.querySelector('.circular-carousel');
    if (!carousel) return;

    const markReady = () => {
      if (!carousel.hasAttribute('data-ready')) return;
      setIsReady(true);
      observer.disconnect();
    };

    if (carousel.hasAttribute('data-ready')) {
      setIsReady(true);
      return;
    }

    const observer = new MutationObserver(markReady);
    observer.observe(carousel, { attributes: true, attributeFilter: ['data-ready'] });

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frameRef} className="activity-carousel-frame">
      <div className="activity-carousel-render" aria-hidden={!isReady} inert={!isReady}>
        <CircularCarousel
          items={items}
          preset={isMobile ? 'orbit' : 'cylinder'}
          intro="rise"
          cardWidth={isMobile ? 170 : 240}
          aspectRatio={4 / 3}
          gap={isMobile ? 20 : 25}
          curve={isMobile ? 0 : 1}
          tilt={isMobile ? undefined : -5}
          perspective={isMobile ? undefined : 2500}
          autoplay="drift"
          speed={isMobile ? 10 : 14}
          interval={3}
          direction="left"
          momentum={0.6}
          snap
          draggable
          pauseOnHover
          focusOnClick
          parallax={isMobile ? 0 : 0.3}
          stretch={isMobile ? 0 : 0.5}
          depthFade={0.5}
          innerShade={0.6}
          cornerRadius={24}
          captions
          fadeColor="#1B5E20"
        />
      </div>
      {!isReady && items.length > 0 && (
        <div className="activity-carousel-fallback" role="list" aria-label="Galeri aktivitas santri">
          {items.map((item) => (
            <figure className="activity-carousel-fallback-card" key={item.src} role="listitem">
              <img src={item.src} alt={item.alt} loading="lazy" decoding="async" width="640" height="480" />
              <figcaption>{item.title || item.alt}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
