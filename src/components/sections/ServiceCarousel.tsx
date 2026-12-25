"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const SELECT_PRICE_CATEGORY_EVENT = "shore-nails:select-price-category";

interface ServiceCarouselItem {
  id: string;
  title: string;
  subtitle: string;
  priceCategoryId: string;
  image: string;
  imageAlt: string;
}

const SERVICE_CARDS: ServiceCarouselItem[] = [
  {
    id: "nail-services",
    title: "Nail Services",
    subtitle: "Full Sets, Refills, Gel & Classic Manicures",
    priceCategoryId: "nail-services",
    image: "/images/service-cards/nail-services.webp",
    imageAlt: "Nail services including full sets, refills, and manicures at Shore Nails",
  },
  {
    id: "pedicure",
    title: "Pedicure",
    subtitle: "Relaxing Spa Soaks, Scrubs & Gel Pedicures",
    priceCategoryId: "pedicure",
    image: "/images/service-cards/pedicure.webp",
    imageAlt: "Relaxing spa pedicure foot care at Shore Nails",
  },
  {
    id: "waxing",
    title: "Waxing Services",
    subtitle: "Gentle Eyebrow, Facial & Body Waxing",
    priceCategoryId: "waxing",
    image: "/images/service-cards/waxing-services.webp",
    imageAlt: "Clean, gentle facial and body waxing services at Shore Nails",
  },
  {
    id: "mens-services",
    title: "Men's Services",
    subtitle: "Sport Manicure, Pedicure & Back Waxing",
    priceCategoryId: "mens-services",
    image: "/images/service-cards/mens-services.webp",
    imageAlt: "Men's sport manicure and grooming services at Shore Nails",
  },
  {
    id: "specialty-services",
    title: "Specialty & Powder Systems",
    subtitle: "Dipping Powder, Tap Gel, Builder Gel & Ombre",
    priceCategoryId: "specialty-services",
    image: "/images/service-cards/specialty-powder.webp",
    imageAlt: "Specialty dipping powder, tap gel, builder gel, and ombre nails at Shore Nails",
  },
];

export function ServiceCarousel() {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const handleSelectService = (priceCategoryId: string) => {
    window.dispatchEvent(
      new CustomEvent<string>(SELECT_PRICE_CATEGORY_EVENT, {
        detail: priceCategoryId,
      }),
    );

    const pricesEl = document.getElementById("prices");
    if (pricesEl) {
      pricesEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollTrack = (direction: "prev" | "next") => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="bg-ivory py-14 sm:py-20 lg:py-24"
    >
      <div className="container-lux">
        <div className="flex flex-col items-center lg:flex-row lg:items-end lg:justify-between gap-6">
          <SectionHeading
            eyebrow="Our Services"
            titleId="services-heading"
            align="left"
            className="text-center lg:text-left mx-auto lg:mx-0"
            title={
              <>
                Salon <span className="italic text-accent">Specialties</span>
              </>
            }
            description="Tap any service category to view its exact menu and pricing."
          />

          {/* Subtle Left / Right Scroll Buttons on Desktop */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0 pb-1">
            <button
              type="button"
              onClick={() => scrollTrack("prev")}
              aria-label="Scroll services left"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-beige bg-sand text-ink transition-colors hover:border-accent hover:text-accent cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack("next")}
              aria-label="Scroll services right"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-beige bg-sand text-ink transition-colors hover:border-accent hover:text-accent cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Smooth horizontal snap-scroll carousel (~1.5 cards visible on mobile, scrollable on desktop) */}
        <div
          ref={trackRef}
          className="mt-8 sm:mt-10 -mx-4 px-4 flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory pb-3 scrollbar-none lg:mx-0 lg:px-0"
          role="list"
          aria-label="Shore Nails service categories"
        >
          {SERVICE_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              role="listitem"
              onClick={() => handleSelectService(card.priceCategoryId)}
              className="group snap-start shrink-0 w-[62vw] max-w-[235px] sm:w-[250px] sm:max-w-none lg:w-[270px] flex flex-col overflow-hidden rounded-2xl border border-beige bg-sand text-left shadow-2xs transition-all duration-200 hover:border-accent hover:shadow-sm focus:outline-hidden cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand border-b border-beige">
                <Image
                  src={card.image}
                  alt={card.imageAlt}
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 270px, (min-width: 640px) 250px, 62vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <div>
                  <h3 className="font-serif text-[1.28rem] sm:text-[1.35rem] leading-snug text-ink font-normal">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft leading-snug">
                    {card.subtitle}
                  </p>
                </div>

                <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                  <span>View Prices</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
