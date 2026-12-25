import Image from "next/image";
import {
  Clock,
  HeartHandshake,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { images } from "@/config/images";
import { OpenStatusBadge } from "@/components/ui/OpenStatusBadge";

const HERO_HIGHLIGHTS = [
  {
    icon: MapPin,
    title: "Local Northfield Care",
    detail: "512 New Rd, Northfield",
  },
  {
    icon: ShieldCheck,
    title: "Hygiene & Detail",
    detail: "Sanitized tools & stations",
  },
  {
    icon: HeartHandshake,
    title: "Walk-ins Welcome",
    detail: "Friendly, attentive team",
  },
  {
    icon: Sparkles,
    title: "Open 7 Days",
    detail: "Flexible daily hours",
  },
] as const;

function StorefrontCard() {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E5DDD3] bg-sand shadow-md">
      <Image
        src={images.hero.src}
        alt={images.hero.alt}
        fill
        priority
        sizes="(min-width: 1024px) 34rem, 94vw"
        className="object-cover object-top saturate-[0.92]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/45 via-ink/10 to-transparent"
      />
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto inline-flex items-center gap-2 rounded-full border border-[#E5DDD3]/90 bg-ivory/95 backdrop-blur-xs px-3.5 py-1.5 text-[0.74rem] sm:text-xs font-medium text-ink shadow-xs">
        <MapPin className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
        <span className="truncate">512 New Rd, Northfield, NJ &bull; Walk-ins Welcome</span>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-ivory pt-24 pb-12 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24"
    >
      {/* Subtle boutique coastal cream & warm sand ambient depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sand/75 via-ivory to-ivory"
      />

      <div className="container-lux relative">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Status, Headline, Story, Hours, CTAs, Mobile Storefront, Highlights */}
          <div className="lg:col-span-7 text-left">
            {/* Refined Pill Badge: Location + Live Status */}
            <div className="flex flex-wrap items-center gap-2.5 animate-fade-up">
              <OpenStatusBadge
                variant="light"
                prefixLabel={siteConfig.shortLocation}
              />
            </div>

            {/* Boutique Serif Headline */}
            <h1
              id="hero-heading"
              className="heading-xl mt-5 animate-fade-up [animation-delay:70ms]"
            >
              Beautiful Nails.{" "}
              <span className="font-serif italic font-normal text-accent">
                Beautiful Moments.
              </span>
            </h1>

            {/* Concise 2-Line Local Brand Story */}
            <p className="mt-4 max-w-xl text-[1rem] sm:text-[1.08rem] leading-relaxed text-ink-soft animate-fade-up [animation-delay:120ms]">
              Located on New Road in Northfield, {siteConfig.shortName} pairs clean, attentive nail care with custom designs and relaxing spa pedicures—so every visit feels calm and consistent.
            </p>

            {/* Daily Hours Strip (America/New_York Storefront Hours) */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-beige bg-sand/85 px-4 py-2.5 text-xs sm:text-sm text-ink animate-fade-up [animation-delay:160ms]">
              <Clock className="h-4 w-4 text-champagne shrink-0" aria-hidden="true" />
              <span className="font-medium">Mon–Fri: 9 AM – 7 PM</span>
              <span aria-hidden="true" className="text-beige-dark">|</span>
              <span className="font-medium">Sat: 9 AM – 6 PM</span>
              <span aria-hidden="true" className="text-beige-dark">|</span>
              <span className="font-medium">Sun: 10 AM – 5 PM</span>
            </div>

            {/* Primary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3 animate-fade-up [animation-delay:200ms]">
              <a
                href={`tel:${siteConfig.contact.phoneLink}`}
                className="btn-primary min-h-[48px] flex-1 sm:flex-none px-7"
                aria-label={`Call Shore Nails at ${siteConfig.contact.phoneDisplay}`}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call Now</span>
              </a>

              <a
                href={siteConfig.contact.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline min-h-[48px] flex-1 sm:flex-none px-7"
                aria-label="Get directions to Shore Nails on Google Maps"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>Directions</span>
              </a>
            </div>

            {/* Mobile Storefront Card: Directly below CTAs, above trust highlights */}
            <div className="mt-6 lg:hidden animate-fade-in">
              <StorefrontCard />
            </div>

            {/* Compact 4-Highlight Trust Grid */}
            <div className="mt-6 lg:mt-7 grid grid-cols-2 gap-2.5 sm:gap-3 border-t border-beige pt-5 animate-fade-up [animation-delay:250ms]">
              {HERO_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-2.5 rounded-xl border border-beige bg-sand/70 px-3.5 py-3"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-beige bg-ivory text-accent">
                      <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-ink leading-tight">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[0.72rem] sm:text-xs text-ink-soft leading-snug">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Right Column: Framed Storefront Photo Card */}
          <div className="hidden lg:block lg:col-span-5 animate-fade-in">
            <StorefrontCard />
          </div>
        </div>
      </div>
    </section>
  );
}
