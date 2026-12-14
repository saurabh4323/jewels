"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api, useStore } from "@/components/StoreProvider";
import { ArrowIcon, ChatIcon, LockIcon, MailIcon, TruckIcon } from "@/components/Icons";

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
      <MailIcon width={18} height={18} className="sub-ic" />
      <input type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
      <button aria-label="Subscribe"><span>Subscribe</span><ArrowIcon width={16} height={16} /></button>
    </form>
  );
}

export default function Footer({ settings, pages, menu }) {
  const pathname = usePathname();
  const groups = {};
  for (const p of pages) (groups[p.footerGroup] ||= []).push(p);
  const order = ["Policy Info", "About Company", "Need Help?"];
  return (
    <>
      {pathname !== "/" && (
        <section className="trust">
          <div className="container">
            <div><span className="trust-ic"><TruckIcon /></span><b>Pan-India Delivery</b><span className="muted small">Dispatch within 24 hours</span></div>
            <div><span className="trust-ic"><LockIcon /></span><b>Safe & Secure</b><span className="muted small">Online payments are currently disabled</span></div>
            <div><span className="trust-ic"><ChatIcon /></span><b>Dedicated Help Center</b><span className="muted small">{settings.supportEmail}</span></div>
          </div>
        </section>
      )}
      <footer className="footer">
        <div className="container news">
          <div>
            <small className="eyebrow">The {settings.siteName} letter</small>
            <h3>New arrivals, gifting ideas &amp; members-only offers</h3>
          </div>
          <Subscribe />
        </div>
        <div className="container footer-grid">
          <div className="f-brand">
            <Link href="/" className="f-logo" aria-label={`${settings.siteName} home`}><img src="/logo-mark.png" alt="" width="252" height="240" /><img src="/logo-word.png" alt={settings.siteName} width="553" height="120" /></Link>
            <p>{settings.tagline || "Jewellery, personalised gifts and hampers for every occasion."}</p>
            <p className="f-contact">
              {settings.address && <span>{settings.address}</span>}
              {settings.supportPhone && <span>{settings.supportPhone}</span>}
              {settings.supportEmail && <a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>}
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            {menu.slice(0, 7).map((c) => <Link key={c.slug} href={`/collections/${c.slug}`}>{c.title}</Link>)}
          </div>
          {order.map((g) => (
            <div key={g}>
              <h4>{g}</h4>
              {(groups[g] || []).map((p) => <Link key={p.slug} href={`/pages/${p.slug}`}>{p.title}</Link>)}
              {g === "Need Help?" && <Link href="/orders">Track Order</Link>}
            </div>
          ))}
        </div>
        <div className="container copyright">
          <span>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</span>
          <span>Made with care in India</span>
        </div>
      </footer>
    </>
  );
}
