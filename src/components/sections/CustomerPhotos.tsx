"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type {
  PublicCustomerPhoto,
  PublicCustomerPhotosResponse,
} from "@/lib/customer-photos/types";
import { staticCustomerPhotos } from "@/data/customerPhotos";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function CustomerPhotos() {
  const [photos, setPhotos] = useState<PublicCustomerPhoto[]>(staticCustomerPhotos);
  const [loaded, setLoaded] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // Touch swipe tracking for mobile carousel (iPhone & Android)
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  useEffect(() => {
    let mounted = true;
    fetch("/api/customer-photos", { method: "GET", cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<PublicCustomerPhotosResponse>) : null,
      )
      .then((data) => {
        if (!mounted) return;
        if (data && Array.isArray(data.photos)) {
          setPhotos(data.photos);
          setCurrentIndex(0);
        }
      })
      .catch(() => {
        // Keep empty list safely on network error
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const total = photos.length;
  const safeIndex = total > 0 ? Math.min(currentIndex, total - 1) : 0;

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Lightbox navigation & Escape key
  useEffect(() => {
    if (viewerIndex === null || total === 0) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewerIndex(null);
      } else if (e.key === "ArrowLeft" && total > 1) {
        setViewerIndex((prev) =>
          prev === null ? null : (prev - 1 + total) % total,
        );
      } else if (e.key === "ArrowRight" && total > 1) {
        setViewerIndex((prev) => (prev === null ? null : (prev + 1) % total));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [viewerIndex, total]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    const touch = e.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null || total <= 1) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartX.current;
    const dy = touch.clientY - touchStartY.current;
    // Only track horizontal drag when horizontal movement dominates vertical scroll
    if (Math.abs(dx) > Math.abs(dy)) {
      setDragOffsetX(Math.max(-90, Math.min(90, dx * 0.45)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || total <= 1) {
      setDragOffsetX(0);
      return;
    }
    const touch = e.changedTouches[0];
    const endX = touch ? touch.clientX : touchStartX.current;
    const dx = endX - touchStartX.current;
    const threshold = 42;

    if (dx <= -threshold) {
      goNext();
    } else if (dx >= threshold) {
      goPrev();
    }

    touchStartX.current = null;
    touchStartY.current = null;
    setDragOffsetX(0);
  };

  const activeViewerPhoto =
    viewerIndex !== null && photos[viewerIndex] ? photos[viewerIndex] : null;

  return (
    <section
      id="customer-photos"
      aria-labelledby="customer-photos-heading"
      className="bg-ivory py-20 sm:py-28 lg:py-32 border-t border-beige"
    >
      <div className="container-lux">
        <SectionHeading
          eyebrow="Real Salon Results"
          titleId="customer-photos-heading"
          title="CUSTOMER PHOTOS"
          description="Real nail designs from our lovely customers"
        />

        {loaded && total === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-beige bg-cream p-8 sm:p-10 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-beige bg-sand/70 text-champagne">
              <Camera className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-serif text-xl sm:text-2xl text-brown font-normal">
              Customer Photos Coming Soon
            </h3>
            <p className="mt-2 text-base leading-relaxed text-ink-soft">
              Real nail photos from our valued guests are being prepared and will appear here shortly.
            </p>
          </div>
        ) : total > 0 ? (
          <>
            {/* ===============================================================
                MOBILE CAROUSEL (< md): 1 large photo, natural aspect ratio,
                finger swipe, >=48px controls, counter, pagination dots
               =============================================================== */}
            <div className="mt-10 md:hidden">
              {/* Swipe Instruction */}
              <p className="mb-3 text-center text-sm font-medium tracking-wide text-taupe">
                Swipe to see more designs
              </p>

              {/* Viewport */}
              <div
                className="relative overflow-hidden rounded-2xl border border-beige bg-cream shadow-xs"
                style={{ touchAction: "pan-y" }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                role="region"
                aria-roledescription="carousel"
                aria-label="Customer nail photos"
              >
                <div
                  className="flex transition-transform duration-300 ease-out"
                  style={{
                    transform: `translateX(calc(-${safeIndex * 100}% + ${dragOffsetX}px))`,
                  }}
                >
                  {photos.map((photo, index) => (
                    <div
                      key={photo.id}
                      className="w-full shrink-0 flex flex-col items-center justify-center bg-sand/30"
                    >
                      <button
                        type="button"
                        onClick={() => setViewerIndex(index)}
                        className="relative block w-full cursor-pointer focus:outline-hidden"
                        aria-label={`View larger customer photo ${index + 1} of ${total}${photo.caption ? `: ${photo.caption}` : ""}`}
                      >
                        <div
                          className="relative w-full overflow-hidden bg-sand/40"
                          style={{
                            aspectRatio: `${photo.width || 4} / ${photo.height || 5}`,
                            maxHeight: "72vh",
                          }}
                        >
                          <Image
                            src={photo.src}
                            alt={photo.alt}
                            fill
                            loading={index === 0 ? "eager" : "lazy"}
                            sizes="94vw"
                            className="object-contain"
                          />
                        </div>
                        <span
                          aria-hidden="true"
                          className="absolute top-3 right-3 flex h-12 w-12 items-center justify-center rounded-full border border-beige bg-cream/90 text-brown shadow-sm"
                        >
                          <Expand className="h-5 w-5" />
                        </span>
                      </button>

                      {photo.caption && (
                        <p className="w-full border-t border-beige bg-cream px-4 py-3 text-center text-base text-brown">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Large Previous / Counter / Next Controls (>= 48px touch targets) */}
              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={total <= 1}
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-beige-dark bg-cream px-4 py-2.5 text-sm font-medium text-brown shadow-2xs transition-colors active:bg-sand disabled:opacity-40 cursor-pointer"
                  aria-label="Previous customer photo"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <p
                  className="text-base font-medium text-brown tabular-nums"
                  aria-live="polite"
                >
                  {safeIndex + 1} of {total}
                </p>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={total <= 1}
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-beige-dark bg-cream px-4 py-2.5 text-sm font-medium text-brown shadow-2xs transition-colors active:bg-sand disabled:opacity-40 cursor-pointer"
                  aria-label="Next customer photo"
                >
                  <span>Next</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Pagination Dots */}
              {total > 1 && (
                <div
                  className="mt-4 flex flex-wrap items-center justify-center gap-1.5"
                  role="tablist"
                  aria-label="Customer photo pages"
                >
                  {photos.map((photo, index) => {
                    const active = index === safeIndex;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Go to photo ${index + 1} of ${total}`}
                        onClick={() => setCurrentIndex(index)}
                        className="flex min-h-[48px] min-w-[24px] items-center justify-center px-1 cursor-pointer"
                      >
                        <span
                          className={`block rounded-full transition-all duration-200 ${
                            active
                              ? "h-2.5 w-6 bg-brown"
                              : "h-2.5 w-2.5 bg-beige-dark"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ===============================================================
                DESKTOP GRID (>= md): Balanced multi-photo layout + viewer
               =============================================================== */}
            <ul
              className="mt-12 hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6"
              aria-label="Customer nail photos"
            >
              {photos.map((photo, index) => (
                <li key={photo.id} className="group flex flex-col">
                  <button
                    type="button"
                    onClick={() => setViewerIndex(index)}
                    className="relative block w-full overflow-hidden rounded-2xl border border-beige bg-sand/30 text-left shadow-xs transition-all duration-300 hover:border-champagne cursor-pointer focus:outline-hidden aspect-[4/5]"
                    aria-label={`Enlarge customer photo ${index + 1}${photo.caption ? `: ${photo.caption}` : ""}`}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      loading="lazy"
                      sizes="(min-width: 1024px) 24rem, 46vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-cream/90 text-brown opacity-0 transition-opacity duration-300 group-hover:opacity-100 shadow-xs"
                    >
                      <Expand className="h-4 w-4" />
                    </span>
                  </button>
                  {photo.caption && (
                    <p className="mt-2.5 px-1 text-sm sm:text-base text-brown">
                      {photo.caption}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>

      {/* ===================================================================
          LARGE IMAGE VIEWER MODAL (Mobile & Desktop)
         =================================================================== */}
      {activeViewerPhoto && viewerIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer photo viewer"
          className="fixed inset-0 z-[100] flex flex-col bg-brown/95 p-4 sm:p-8"
          onClick={() => setViewerIndex(null)}
        >
          {/* Top Bar with Obvious Close Button (>= 48px) */}
          <div
            className="flex items-center justify-between gap-4 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm sm:text-base font-medium text-cream tabular-nums">
              {viewerIndex + 1} of {total}
            </span>
            <button
              type="button"
              onClick={() => setViewerIndex(null)}
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-full border border-cream/30 bg-cream px-5 py-2.5 text-sm font-semibold text-brown shadow-md transition-colors hover:bg-sand cursor-pointer"
              aria-label="Close photo viewer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          {/* Main Image preserving original aspect ratio */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative max-h-full max-w-full overflow-hidden rounded-xl bg-black/20"
              style={{
                aspectRatio: `${activeViewerPhoto.width || 4} / ${activeViewerPhoto.height || 5}`,
                width: "min(92vw, 760px)",
                maxHeight: "74vh",
              }}
            >
              <Image
                src={activeViewerPhoto.src}
                alt={activeViewerPhoto.alt}
                fill
                sizes="92vw"
                className="object-contain"
              />
            </div>
          </div>

          {/* Caption + Prev/Next Controls (>= 48px) */}
          <div
            className="pt-3 flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {activeViewerPhoto.caption && (
              <p className="max-w-xl text-center text-base text-cream">
                {activeViewerPhoto.caption}
              </p>
            )}

            {total > 1 && (
              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setViewerIndex((prev) =>
                      prev === null ? 0 : (prev - 1 + total) % total,
                    )
                  }
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-cream/25 bg-cream/15 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-cream/25 cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setViewerIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % total,
                    )
                  }
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border border-cream/25 bg-cream/15 px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-cream/25 cursor-pointer"
                  aria-label="Next photo"
                >
                  <span>Next</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
