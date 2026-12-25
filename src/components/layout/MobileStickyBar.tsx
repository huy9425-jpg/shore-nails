import { Navigation, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

export function MobileStickyBar() {
  return (
    <div
      role="region"
      aria-label="Quick salon actions"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-beige bg-ivory/95 backdrop-blur-md px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-8px_rgba(46,42,39,0.12)]"
    >
      <div className="mx-auto flex max-w-md items-center gap-3">
        <a
          href={`tel:${siteConfig.contact.phoneLink}`}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold tracking-[0.08em] text-white uppercase shadow-xs transition-colors active:bg-accent-hover"
          aria-label={`Call Shore Nails at ${siteConfig.contact.phoneDisplay}`}
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span>Call Now</span>
        </a>

        <a
          href={siteConfig.contact.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-accent bg-ivory px-4 py-2.5 text-sm font-semibold tracking-[0.08em] text-accent uppercase transition-colors active:bg-sand"
          aria-label="Get directions to Shore Nails on Google Maps"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          <span>Directions</span>
        </a>
      </div>
    </div>
  );
}
