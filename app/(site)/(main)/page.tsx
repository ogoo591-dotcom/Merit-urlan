import { AboutSection } from "@/features/home/components/about-section";
import { FaqSection } from "@/features/home/components/faq-section";
import { GallerySection } from "@/features/home/components/gallery-section";
import { HomeHero } from "@/features/home/components/home-hero";
import { ServicesSection } from "@/features/home/components/services-section";
import { WhySection } from "@/features/home/components/why-section";
import { PATTERNS_OPEN } from "@/lib/site-config";
import { getPatterns } from "@/server/services/patterns/queries";

export default async function HomePage() {
  const [latestPattern] = PATTERNS_OPEN ? await getPatterns({ sort: "new" }) : [];

  return (
    <>
      <main className="snap-page text-stone-900">
        <HomeHero />
        <AboutSection />
        <ServicesSection patternImage={latestPattern?.cover.src ?? null} />
        <GallerySection />
        <WhySection />
        <FaqSection />
      </main>
    </>
  );
}
