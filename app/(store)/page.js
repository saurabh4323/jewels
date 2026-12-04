import Link from "next/link";
import HeroSlider from "@/components/HeroSlider";
import HomeSections from "@/components/HomeSections";
import { getHomeData } from "@/lib/catalog";
import { img } from "@/lib/format";

export default async function HomePage() {
  const { banners, sections, offers, iconCollections, settings } = await getHomeData();
  return (
    <>
      <div className="container">
        <div className="icon-row">
          <Link href="/collections/all" className="icon-item">
            <img src="/all.svg" alt="" />
            All Products
          </Link>
          {iconCollections.map((c) => (
            <Link key={c._id} href={`/collections/${c.slug}`} className="icon-item">
              <img src={img(c.image, 200)} alt="" />
              {c.title}
            </Link>
          ))}
        </div>
        <HeroSlider banners={banners.filter((b) => b.placement === "hero")} />
      </div>
      <HomeSections sections={sections} offers={offers} banners={banners} testimonials={settings.testimonials} />
    </>
  );
}
