import Image from "next/image";
import { ShieldCheck, Sparkles, Sofa, HeartHandshake } from "lucide-react";
import { siteConfig } from "@/config/site";
import { images } from "@/config/images";

const highlights = [
  {
    icon: ShieldCheck,
    title: "Clean & Sanitized",
    text: "Every tool and workstation is thoroughly cleaned and sanitized for your peace of mind.",
  },
  {
    icon: Sparkles,
    title: "Skilled Craftsmanship",
    text: "Careful shaping, neat cuticles, and durable finishes tailored to your everyday style.",
  },
  {
    icon: Sofa,
    title: "Relaxing Spa Setting",
    text: "A calm, welcoming Northfield studio designed to help you slow down and unwind.",
  },
  {
    icon: HeartHandshake,
    title: "Walk-Ins Welcome",
    text: "Friendly, attentive service 7 days a week — drop by or call ahead anytime.",
  },
];

export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative bg-ivory py-14 sm:py-20 lg:py-24"
    >
      <div className="container-lux">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Single Properly Aligned Salon Image */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-beige bg-sand shadow-2xs">
              <Image
                src={images.aboutMain.src}
                alt={images.aboutMain.alt}
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 30rem, 92vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Concise About & Why Us Copy */}
          <div className="lg:col-span-7">
            <p className="eyebrow">About Shore Nails</p>
            <h2 id="about-heading" className="heading-lg mt-3">
              Thoughtful Nail Care in{" "}
              <span className="font-serif italic text-accent">
                Northfield, NJ
              </span>
            </h2>

            <p className="mt-4 text-base sm:text-[1.0625rem] leading-relaxed text-ink-soft">
              Located on New Road in Northfield, {siteConfig.shortName} combines clean, attentive care with custom nail artistry and soothing spa pedicures—so every visit feels easy, relaxing, and consistent.
            </p>

            {/* 4 Scannable Highlights */}
            <div className="mt-7 grid gap-4 sm:grid-cols-2 border-t border-beige pt-6">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-xl border border-beige bg-sand/70 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ivory border border-beige text-accent">
                      <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-serif text-[1.18rem] text-ink font-normal leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                        {item.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
