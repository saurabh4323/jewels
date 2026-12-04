"use client";

import Link from "next/link";
import { useState } from "react";
import { api, useStore } from "@/components/StoreProvider";

function Subscribe() {
  const { notify } = useStore();
  const [email, setEmail] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/subscribe", { method: "POST", body: { email } });
      notify(r.message);
      setEmail("");
    } catch (err) {
      notify(err.message, "err");
    }
  };
  return (
    <form className="subscribe" onSubmit={submit}>
      <input type="email" required placeholder="✉  Enter email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
      <button aria-label="Subscribe">→</button>
    </form>
  );
}

export default function Footer({ settings, pages, menu }) {
  const groups = {};
  for (const p of pages) (groups[p.footerGroup] ||= []).push(p);
  const order = ["Policy Info", "About Company", "Need Help?"];
  return (
    <>
      <section className="trust">
        <div className="container">
          <div><b>🚚 Pan-India Delivery</b><span className="muted small">Dispatch within 24 hours</span></div>
          <div><b>🔒 Safe & Secure</b><span className="muted small">Online payments are currently disabled</span></div>
          <div><b>💬 Dedicated Help Center</b><span className="muted small">{settings.supportEmail}</span></div>
        </div>
      </section>
      <footer className="footer">
        <div className="container footer-grid">
          {order.map((g) => (
            <div key={g}>
              <h4>{g}</h4>
              {(groups[g] || []).map((p) => <Link key={p.slug} href={`/pages/${p.slug}`}>{p.title}</Link>)}
              {g === "Need Help?" && <Link href="/orders">Track Order</Link>}
            </div>
          ))}
          <div>
            <h4>Shop</h4>
            {menu.slice(0, 7).map((c) => <Link key={c.slug} href={`/collections/${c.slug}`}>{c.title}</Link>)}
          </div>
          <div>
            <h4>Subscribe Now</h4>
            <span className="muted small">Get updates on new arrivals, offers and coupons.</span>
            <Subscribe />
            <p className="small muted mt-16">{settings.address}<br />{settings.supportPhone}</p>
          </div>
        </div>
        <div className="container copyright">
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
        </div>
      </footer>
    </>
  );
}
