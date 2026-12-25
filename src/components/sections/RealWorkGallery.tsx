"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type {
  PublicCustomerPhoto,
  PublicCustomerPhotosResponse,
} from "@/lib/customer-photos/types";
import { staticCustomerPhotos } from "@/data/customerPhotos";
import { SectionHeading } from "@/components/ui/SectionHeading";

const INITIAL_VISIBLE_COUNT = 9;
const LOAD_MORE_STEP = 9;

export function RealWorkGallery() {
  const [photos, setPhotos] = useState<PublicCustomerPhoto[]>(staticCustomerPhotos);
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_COUNT);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Touch swipe tracking for Lightbox
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/customer-photos", { method: "GET", cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<PublicCustomerPhotosResponse>) : null,
      )
      .then((data) => {
        if (!mounted || !data) return;
        if (Array.isArray(data.photos) && data.photos.length > 0) {
          setPhotos(data.photos);
        }
      })
      .catch(() => {
        // Keep static real customer photos on network fallback
      });

    return () => {
      mounted = false;
    };
  }, []);

  const total = photos.length;
  const visiblePhotos = photos.slice(0, visibleCount);
  const remainingCount = Math.max(0, total - visibleCount);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + total) % total));
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % total));
  }, [total]);

  // Body scroll lock & keyboard navigation when Lightbox is open
  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, goPrev, goNext]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartX.current;
    const dy = touch.clientY - touchStartY.current;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      if (dx < 0) goNext();
      else goPrev();
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const activePhoto =
    lightboxIndex !== null && photos[lightboxIndex] ? photos[lightboxIndex] : null;

  return (
    <section
      id="gallery"
      aria-labelledby="real-work-heading"
      className="bg-sand/50 py-14 sm:py-20 lg:py-24 border-y border-beige"
    >
      <div className="container-lux">
        <SectionHeading
          eyebrow="Client Gallery"
          titleId="real-work-heading"
          title="Real Work"
          description="100% real sets done at Shore Nails"
        />

        {/* Instagram-style 3-column square grid */}
        <ul
          className="mt-8 sm:mt-10 grid grid-cols-3 gap-1.5 sm:gap-3"
          aria-label="Real nail designs done at Shore Nails"
        >
          {visiblePhotos.map((photo, index) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="group relative block aspect-square w-full overflow-hidden rounded-lg sm:rounded-xl border border-beige bg-sand focus:outline-hidden cursor-pointer"
                aria-label={`View real nail set ${index + 1} of ${total}`}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 20rem, 33vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </button>
            </li>
          ))}
        </ul>

        {/* Inline Load More Pagination */}
        {remainingCount > 0 && (
          <div className="mt-7 sm:mt-9 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
              className="btn-outline min-h-[48px] px-8 cursor-pointer"
            >
              Load More ({remainingCount} more)
            </button>
          </div>
        )}
      </div>

      {/* Full-Screen Lightbox with Touch Swipe & Body Scroll Lock */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Real nail photo viewer"
          className="fixed inset-0 z-[100] flex flex-col bg-ink/95 p-4 sm:p-6"
          onClick={() => setLightboxIndex(null)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between gap-4 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm sm:text-base font-medium text-ivory tabular-nums">
              {lightboxIndex + 1} / {total}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-ivory px-4 py-2 text-sm font-semibold text-ink shadow-md transition-colors hover:bg-sand cursor-pointer"
              aria-label="Close photo viewer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          {/* Image Canvas */}
          <div
            className="relative flex flex-1 items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative max-h-full max-w-full overflow-hidden rounded-xl"
              style={{
                aspectRatio: `${activePhoto.width || 3} / ${activePhoto.height || 4}`,
                width: "min(92vw, 680px)",
                maxHeight: "75vh",
              }}
            >
              <Image
                src={activePhoto.src}
                alt={activePhoto.alt}
                fill
                sizes="92vw"
                className="object-contain"
              />
            </div>
          </div>

          {/* Prev / Next Controls */}
          {total > 1 && (
            <div
              className="pt-3 flex items-center justify-center gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-ivory/25 bg-ivory/15 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-ivory/25 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-ivory/25 bg-ivory/15 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-ivory/25 cursor-pointer"
                aria-label="Next photo"
              >
                <span>Next</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
