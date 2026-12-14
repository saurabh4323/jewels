import { BoxIcon, ShieldIcon, SparkleIcon, TruckIcon } from "@/components/Icons";
import { inr } from "@/lib/format";

export default function Perks({ settings }) {
  const free = Number(settings.freeShippingAbove) || 0;
  const items = [
    [TruckIcon, "Dispatch in 24 hours", "Pan-India delivery"],
    [SparkleIcon, "Personalised for you", "Names, dates & messages"],
    [BoxIcon, "Gift-ready packaging", "Free gift message card"],
    [ShieldIcon, free ? `Free delivery over ${inr(free)}` : "Free delivery", "On every eligible order"],
  ];
  return (
    <section className="perks" aria-label="Why shop with us">
      <div className="container perks-row">
        {items.map(([Icon, title, sub], i) => (
          <div key={title} className="perk" style={{ "--d": `${i * 90}ms` }}>
            <Icon width={26} height={26} />
            <div><b>{title}</b><span>{sub}</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}
