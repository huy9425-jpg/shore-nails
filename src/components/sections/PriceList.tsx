"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { priceList, unlistedPriceNotice, type PriceCategory } from "@/data/prices";
import type { PublicPricingResponse } from "@/lib/pricing/types";
import { siteConfig } from "@/config/site";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SELECT_PRICE_CATEGORY_EVENT } from "@/components/sections/ServiceCarousel";

const DEFAULT_CATEGORY_ID = "nail-services";

export function PriceList() {
  const [categories, setCategories] = useState<PriceCategory[]>(() => priceList);
  const [activeTab, setActiveTab] = useState<string>(DEFAULT_CATEGORY_ID);

  // Sync live pricing from Supabase if configured
  useEffect(() => {
    let mounted = true;

    fetch("/api/prices", {
      method: "GET",
      cache: "no-store",
    })
      .then((res) => (res.ok ? (res.json() as Promise<PublicPricingResponse>) : null))
      .then((data) => {
        if (!mounted || !data) return;
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(() => {
        // Fallback silently to static priceList
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Listen for ServiceCarousel card selections to activate matching price tab
  useEffect(() => {
    const onSelectCategory = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      const targetId = customEvent.detail;
      if (typeof targetId === "string" && targetId.length > 0) {
        setActiveTab(targetId);
      }
    };

    window.addEventListener(SELECT_PRICE_CATEGORY_EVENT, onSelectCategory);
    return () => {
      window.removeEventListener(SELECT_PRICE_CATEGORY_EVENT, onSelectCategory);
    };
  }, []);

  const activeCategory =
    categories.find((cat) => cat.id === activeTab) ?? categories[0];

  return (
    <section
      id="prices"
      aria-labelledby="prices-heading"
      className="relative bg-sand/50 py-14 sm:py-20 lg:py-24 border-y border-beige"
    >
      <div className="container-lux">
        <SectionHeading
          eyebrow="Transparent Pricing"
          titleId="prices-heading"
          title={
            <>
              Salon Menu &amp; <span className="italic text-accent">Price List</span>
            </>
          }
          description="Clear pricing in USD for nail care, spa pedicures, waxing, and men's services."
        />

        {/* Horizontally scrollable category tabs (>= 44px touch targets) */}
        <div className="mt-8 sm:mt-10">
          <div
            role="tablist"
            aria-label="Filter price categories"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 scrollbar-none"
          >
            {categories.map((cat) => {
              const isActive = activeCategory?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(cat.id)}
                  className={`min-h-[44px] shrink-0 rounded-full border px-5 py-2.5 text-[0.82rem] sm:text-[0.86rem] font-medium tracking-[0.06em] uppercase transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "border-accent bg-accent text-white shadow-xs"
                      : "border-beige bg-ivory text-ink hover:border-accent hover:text-accent"
                  }`}
                >
                  {cat.category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Active Category Card (zero empty right-column whitespace gap) */}
        {activeCategory && (
          <div className="mt-6 sm:mt-8 mx-auto max-w-3xl rounded-2xl border border-beige bg-ivory p-5 sm:p-8 shadow-2xs">
            <div className="border-b border-beige pb-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-serif text-[1.6rem] sm:text-[1.9rem] text-ink font-normal">
                  {activeCategory.category}
                </h3>
                <span className="text-[0.74rem] tracking-[0.18em] text-champagne uppercase font-semibold shrink-0">
                  USD
                </span>
              </div>
              {activeCategory.description && (
                <p className="mt-1.5 text-sm sm:text-base text-ink-soft leading-relaxed">
                  {activeCategory.description}
                </p>
              )}
            </div>

            <ul className="mt-2 divide-y divide-beige/80">
              {activeCategory.items.map((item) => {
                const isContactPrice =
                  item.isUnconfirmed ||
                  item.price.toLowerCase().includes("contact");
                return (
                  <li
                    key={item.name}
                    className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4 py-3.5 sm:py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[1rem] sm:text-[1.08rem] font-medium text-ink">
                        {item.name}
                      </span>
                      {item.duration && (
                        <span className="block text-xs sm:text-sm text-ink-soft mt-0.5">
                          {item.duration}
                        </span>
                      )}
                      {item.note && (
                        <span className="block text-xs sm:text-sm text-ink-soft italic mt-0.5">
                          {item.note}
                        </span>
                      )}
                    </div>

                    {/* Dotted leader on tablet/desktop */}
                    <div
                      aria-hidden="true"
                      className="hidden sm:block flex-1 max-w-[140px] border-b border-dotted border-beige-dark mb-1.5"
                    />

                    {isContactPrice ? (
                      <span className="inline-flex items-center rounded-full border border-beige bg-sand px-3.5 py-1 text-xs sm:text-[0.82rem] font-medium text-ink-soft self-start sm:self-auto shrink-0">
                        Contact us for pricing
                      </span>
                    ) : (
                      <span className="font-serif text-[1.28rem] sm:text-[1.45rem] font-normal text-ink tracking-tight shrink-0 tabular-nums">
                        {item.price}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Compact Consultation Callout */}
        <div className="mt-8 mx-auto max-w-3xl rounded-2xl border border-beige bg-ivory p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-sm sm:text-base font-medium text-ink">
              {unlistedPriceNotice.text}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-ink-soft">
              {unlistedPriceNotice.phonePrompt}
            </p>
          </div>
          <a
            href={`tel:${siteConfig.contact.phoneLink}`}
            className="btn-primary min-h-[48px] px-6 shrink-0 w-full sm:w-auto"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call For Quote</span>
          </a>
        </div>
      </div>
    </section>
  );
}
