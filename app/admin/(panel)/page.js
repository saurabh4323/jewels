"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { inr } from "@/lib/format";

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/admin/stats").then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setS(d);
    }).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="error-box">{err}</div>;
  if (!s) return <p className="muted">Loading dashboard…</p>;
  return (
    <>
      <h1>Dashboard</h1>
      <p className="muted">Overview of the store. All orders here are test orders.</p>
      <div className="stats mt-16">
        <div className="stat"><span className="muted small">Revenue (test)</span><b>{inr(s.revenue)}</b></div>
        <div className="stat"><span className="muted small">Orders</span><b>{s.orders}</b></div>
        <div className="stat"><span className="muted small">Customers</span><b>{s.customers}</b></div>
        <div className="stat"><span className="muted small">Products (active / total)</span><b>{s.activeProducts} / {s.products}</b></div>
      </div>
      <div className="row wrap mt-16">
        {["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"].map((k) => (
          <span key={k} className="pill grey">{k}: {s.byStatus[k] || 0}</span>
        ))}
        <span className="pill">Unread messages: {s.openMessages}</span>
        <span className="pill">Reviews: {s.reviews}</span>
      </div>
      <div className="two-col" style={{ gridTemplateColumns: "1fr 340px" }}>
        <div className="card">
          <div className="row between"><h3>Recent orders</h3><Link className="link small" href="/admin/orders">View all</Link></div>
          {s.recent.length === 0 ? <p className="muted">No orders yet.</p> : (
            <table className="table mt-8">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {s.recent.map((o) => (
                  <tr key={o._id}>
                    <td><Link className="link" href={`/admin/orders/${o._id}`}>#{o.number}</Link></td>
                    <td>{o.address?.name}</td>
                    <td>{inr(o.total)}</td>
                    <td><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h3>Low stock</h3>
          {s.lowStock.length === 0 ? <p className="muted small">All products have 10+ in stock.</p> : s.lowStock.map((p) => (
            <div key={p._id} className="row between small" style={{ padding: "6px 0" }}>
              <Link className="link" href={`/admin/products/${p._id}`}>{p.title}</Link><span className="pill red">{p.stock}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
