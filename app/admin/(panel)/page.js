"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { img, inr } from "@/lib/format";
import {
  AlertI, ArrowR, BanI, BoxI, CartI, CheckI, ClipboardI, ClockI, MailI, PlusI, RupeeI, StarI, SunI, TicketI, TruckI, UsersI,
} from "@/components/admin/AdminIcons";

const STATUSES = [
  ["placed", "Placed", ClockI, "amber"],
  ["confirmed", "Confirmed", CheckI, "olive"],
  ["packed", "Packed", BoxI, "violet"],
  ["shipped", "Shipped", TruckI, "sky"],
  ["delivered", "Delivered", CheckI, "green"],
  ["cancelled", "Cancelled", BanI, "rose"],
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Bars({ series }) {
  const max = Math.max(1, ...series.map((d) => d.revenue));
  return (
    <div className="bars" role="img" aria-label="Revenue for the last 14 days">
      {series.map((d) => {
        const h = d.revenue ? Math.max(8, (d.revenue / max) * 100) : 4;
        const label = new Date(d.day + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        return (
          <div key={d.day} className="bar-col" title={`${label}: ${inr(d.revenue)} · ${d.orders} orders`}>
            <span className={`bar ${d.revenue ? "" : "zero"}`} style={{ height: `${h}%` }} />
          </div>
        );
      })}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="dash">
      <div className="dash-hero"><div className="card sk" style={{ height: 280 }} /><div className="card sk" style={{ height: 280 }} /></div>
      <div className="kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="card sk" style={{ height: 104 }} />)}</div>
    </div>
  );
}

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
  if (!s) return <Skeleton />;

  const last7 = s.series.slice(-7).reduce((a, d) => a + d.revenue, 0);
  const prev7 = s.series.slice(0, 7).reduce((a, d) => a + d.revenue, 0);
  const change = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : null;
  const aov = s.paidOrders ? s.revenue / s.paidOrders : 0;
  const statusMax = Math.max(1, ...STATUSES.map(([k]) => s.byStatus[k] || 0));
  const todo = [
    s.byStatus.placed && { href: "/admin/orders", icon: ClipboardI, tone: "amber", text: `${s.byStatus.placed} new order${s.byStatus.placed > 1 ? "s" : ""} to confirm` },
    s.openMessages && { href: "/admin/contacts", icon: MailI, tone: "rose", text: `${s.openMessages} unread message${s.openMessages > 1 ? "s" : ""}` },
    s.pendingReviews && { href: "/admin/reviews", icon: StarI, tone: "violet", text: `${s.pendingReviews} review${s.pendingReviews > 1 ? "s" : ""} awaiting approval` },
    s.lowStock.length && { href: "/admin/products", icon: AlertI, tone: "amber", text: `${s.lowStock.length} product${s.lowStock.length > 1 ? "s" : ""} running low` },
  ].filter(Boolean);

  return (
    <div className="dash">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">How the store is doing today. All orders are test orders.</p>
        </div>
        <div className="row">
          <Link href="/admin/offers/new" className="btn btn-ghost btn-sm"><TicketI width={16} height={16} />New coupon</Link>
          <Link href="/admin/products/new" className="btn btn-sm"><PlusI width={16} height={16} />Add product</Link>
        </div>
      </div>

      <div className="dash-hero">
        <section className="card revenue-card">
          <div className="row between">
            <div className="row"><span className="ic olive"><RupeeI /></span><h3>Total sales</h3></div>
            <span className="muted small">Last 14 days</span>
          </div>
          <div className="rev-main">
            <div>
              <div className="big">{inr(s.revenue)}</div>
              <p className="small" style={{ margin: "4px 0 0" }}>
                {change === null ? <span className="muted">No sales in the previous week to compare with</span> : (
                  <><b className={change >= 0 ? "up" : "down"}>{change >= 0 ? "▲" : "▼"} {Math.abs(change)}%</b> <span className="muted">vs previous 7 days</span></>
                )}
              </p>
            </div>
          </div>
          <Bars series={s.series} />
          <div className="rev-foot">
            <div><b>{s.orders}</b><span>Orders</span></div>
            <div><b>{inr(aov)}</b><span>Avg. order value</span></div>
            <div><b>{inr(last7)}</b><span>This week</span></div>
          </div>
        </section>

        <section className="card welcome-card">
          <div className="row"><span className="ic amber"><SunI /></span><div><h3>{greeting()}</h3><span className="muted small">Here's what needs your attention</span></div></div>
          {todo.length === 0 ? (
            <div className="all-clear"><span className="ic green"><CheckI /></span><div><b>You're all caught up</b><p className="muted small">No new orders, messages or reviews waiting.</p></div></div>
          ) : (
            <div className="todo">
              {todo.map((t) => (
                <Link key={t.href + t.text} href={t.href} className="todo-row">
                  <span className={`ic ${t.tone}`}><t.icon /></span><span className="grow">{t.text}</span><ArrowR width={16} height={16} />
                </Link>
              ))}
            </div>
          )}
          <div className="quick">
            <Link href="/admin/banners"><b>Banners</b><span>Edit the hero slider</span></Link>
            <Link href="/admin/sections"><b>Home sections</b><span>Reorder the home page</span></Link>
            <Link href="/admin/settings"><b>Announcements</b><span>Top bar messages</span></Link>
          </div>
        </section>
      </div>

      <div className="kpis">
        <Link href="/admin/orders" className="card kpi"><span className="ic olive"><CartI /></span><div><span>Orders</span><b>{s.orders}</b></div></Link>
        <Link href="/admin/users" className="card kpi"><span className="ic sky"><UsersI /></span><div><span>Customers</span><b>{s.customers}</b></div></Link>
        <Link href="/admin/products" className="card kpi"><span className="ic violet"><BoxI /></span><div><span>Live products</span><b>{s.activeProducts}<small> / {s.products}</small></b></div></Link>
        <Link href="/admin/reviews" className="card kpi"><span className="ic amber"><StarI /></span><div><span>Reviews</span><b>{s.reviews}</b></div></Link>
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h3>Order fulfilment</h3><Link className="view-all" href="/admin/orders">View all <ArrowR width={14} height={14} /></Link></div>
          <div className="fulfil">
            {STATUSES.map(([k, label, Icon, tone]) => (
              <div key={k} className="fulfil-row">
                <span className={`ic sm ${tone}`}><Icon /></span>
                <div className="grow">
                  <div className="row between"><span>{label}</span><b>{s.byStatus[k] || 0}</b></div>
                  <div className={`meter ${tone}`}><span style={{ width: `${((s.byStatus[k] || 0) / statusMax) * 100}%` }} /></div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h3>Bestsellers</h3><Link className="view-all" href="/admin/products">Catalog <ArrowR width={14} height={14} /></Link></div>
          <div className="mini-list">
            {s.topProducts.map((p, i) => (
              <Link key={p._id} href={`/admin/products/${p._id}`} className="mini-row">
                <span className="rank">{i + 1}</span>
                <img src={img(p.image, 100)} alt="" />
                <span className="grow clamp">{p.title}</span>
                <span className="muted small nowrap">{p.sold} sold</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h3>Low stock</h3><span className="muted small">Under 10 left</span></div>
          {s.lowStock.length === 0 ? (
            <div className="empty-mini"><span className="ic green"><CheckI /></span><p className="muted small">Every product has 10 or more in stock.</p></div>
          ) : (
            <div className="mini-list">
              {s.lowStock.map((p) => (
                <Link key={p._id} href={`/admin/products/${p._id}`} className="mini-row">
                  <img src={img(p.image, 100)} alt="" />
                  <span className="grow clamp">{p.title}</span>
                  <span className={`pill ${p.stock === 0 ? "red" : "amber"}`}>{p.stock === 0 ? "Out" : `${p.stock} left`}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head"><h3>Recent orders</h3><Link className="view-all" href="/admin/orders">View all <ArrowR width={14} height={14} /></Link></div>
        {s.recent.length === 0 ? (
          <div className="empty-mini"><span className="ic olive"><CartI /></span><p className="muted small">No orders yet. New orders will show up here.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="table soft">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead>
              <tbody>
                {s.recent.map((o) => (
                  <tr key={o._id}>
                    <td><Link className="strong-link" href={`/admin/orders/${o._id}`}>#{o.number}</Link></td>
                    <td>{o.address?.name || "—"}</td>
                    <td className="muted">{o.items?.reduce((a, i) => a + (i.qty || 0), 0)} items</td>
                    <td><b>{inr(o.total)}</b></td>
                    <td><StatusPill status={o.status} /></td>
                    <td className="muted">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
