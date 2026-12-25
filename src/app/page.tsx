import { Header } from "@/components/layout/Header";
import { Hero } from "@/components/sections/Hero";
import { RealWorkGallery } from "@/components/sections/RealWorkGallery";
import { ServiceCarousel } from "@/components/sections/ServiceCarousel";
import { PriceList } from "@/components/sections/PriceList";
import { CustomerReviews } from "@/components/sections/CustomerReviews";
import { LocationMap } from "@/components/sections/LocationMap";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/layout/Footer";
import { MobileStickyBar } from "@/components/layout/MobileStickyBar";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ivory text-ink">
      <Header />
      <main id="main-content">
        <Hero />
        <RealWorkGallery />
        <ServiceCarousel />
        <PriceList />
        <CustomerReviews />
        <LocationMap />
        <Contact />
      </main>
      <Footer />
      <MobileStickyBar />
    </div>
  );
}
