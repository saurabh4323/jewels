"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/components/StoreProvider";
import { img, inr } from "@/lib/format";

export default function OrdersPage() {
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    api("/api/orders").then((d) => setOrders(d.orders)).catch(() => setOrders([]));
  }, []);
  return (
    <AccountShell title="My Orders">
      {orders === null && <p className="muted">Loading…</p>}
      {orders?.length === 0 && (
        <div className="card empty">
          <p>You haven&apos;t placed any orders yet.</p>
          <Link href="/collections/all" className="btn">Start Shopping</Link>
        </div>
      )}
      <div style={{ display: "grid", gap: 12 }}>
        {orders?.map((o) => (
          <Link key={o._id} href={`/orders/${o._id}`} className="card" style={{ display: "block" }}>
            <div className="row between wrap">
              <div><b>Order #{o.number}</b><div className="small muted">Placed on {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · Delivery {o.deliveryDate}</div></div>
              <div className="row"><StatusPill status={o.status} /><b>{inr(o.total)}</b></div>
            </div>
            <div className="row mt-8">
              {o.items.slice(0, 5).map((i, idx) => <img key={idx} src={img(i.image, 120)} alt={i.title} style={{ width: 52, height: 52, borderRadius: 8, objectFit: "cover" }} />)}
              {o.items.length > 5 && <span className="small muted">+{o.items.length - 5} more</span>}
            </div>
          </Link>
        ))}
      </div>
    </AccountShell>
  );
}
