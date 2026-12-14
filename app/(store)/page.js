import HeroSlider from "@/components/HeroSlider";
import HomeSections from "@/components/HomeSections";
import Marquee from "@/components/Marquee";
import Perks from "@/components/Perks";
import RevealScope from "@/components/RevealScope";
import { getHomeData } from "@/lib/catalog";

export default async function HomePage() {
  const { banners, sections, offers, settings } = await getHomeData();
  return (
    <RevealScope className="home">
      <HeroSlider banners={banners.filter((b) => b.placement === "hero")} />
      <Perks settings={settings} />
      <HomeSections sections={sections} offers={offers} banners={banners} testimonials={settings.testimonials} />
      <Marquee />
    </RevealScope>
  );
}
