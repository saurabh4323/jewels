import Link from "next/link";
import { OfferCards } from "@/components/HomeSections";
import { connectDB, plain } from "@/lib/db";
import { Offer } from "@/lib/models";

export const metadata = { title: "Offers & Coupons" };

export default async function OffersPage() {
  await connectDB();
  const offers = plain(await Offer.find({ active: true }).sort({ createdAt: 1 }).lean());
  return (
    <div className="container" style={{ paddingBottom: 40 }}>
      <div className="breadcrumb"><Link href="/">Home</Link> / Offers</div>
      <h1 style={{ marginBottom: 6 }}>Offers & Coupons</h1>
      <p className="muted" style={{ marginBottom: 20 }}>Tap a code to copy it, then apply it in your cart.</p>
      {offers.length ? <OfferCards offers={offers} /> : <div className="empty">No offers right now. Check back soon!</div>}
    </div>
  );
}
