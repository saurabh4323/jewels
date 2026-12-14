"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RESOURCES } from "@/lib/adminConfig";
import {
  AlertI, BoxI, CartI, ClipboardI, ExternalI, FileI, GridI, HomeI, ImageI, InboxI, LayersI, LogoutI,
  MailI, MenuI, SearchI, SettingsI, StarI, StoreI, TicketI, UsersI, XI,
} from "@/components/admin/AdminIcons";

const ICONS = {
  products: BoxI, collections: LayersI, banners: ImageI, sections: GridI, offers: TicketI, pages: FileI,
  orders: ClipboardI, users: UsersI, reviews: StarI, contacts: MailI, subscribers: InboxI,
};

const GROUPS = [
  ["Catalog", ["products", "collections"]],
  ["Storefront", ["banners", "sections", "offers", "pages"]],
  ["Sales", ["orders", "users", "reviews"]],
  ["Inbox", ["contacts", "subscribers"]],
];

function initials(name) {
  return String(name || "A").split(/\s+/).filter((w) => /^[A-Z0-9]/.test(w)).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "A";
}

export default function AdminShell({ siteName, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState(null);
  const [me, setMe] = useState(null);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const menuRef = useRef(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    fetch("/api/admin/stats").then((r) => (r.ok ? r.json() : null)).then((d) => d && setCounts(d)).catch(() => {});
  }, [pathname]);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)).then((d) => setMe(d?.user || null)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };
  const search = (e) => {
    e.preventDefault();
    const v = q.trim();
    const target = /^\d+$/.test(v) ? "orders" : "products";
    router.push(`/admin/${target}${v ? `?q=${encodeURIComponent(v)}` : ""}`);
  };
  const is = (href) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  const badge = (k) => {
    if (!counts) return null;
    if (k === "orders" && counts.byStatus?.placed) return counts.byStatus.placed;
    if (k === "contacts" && counts.openMessages) return counts.openMessages;
    return null;
  };

  return (
    <div className={`admin ${open ? "nav-open" : ""}`}>
      <aside className="admin-side" aria-label="Admin navigation">
        <div className="as-brand">
          <span className="logo-mark"><img src="/logo-mark.png" alt="" /></span>
          <div>
            <b>{siteName}</b>
            <small>Store admin</small>
          </div>
          <button className="as-close" onClick={() => setOpen(false)} aria-label="Close menu"><XI /></button>
        </div>
        <nav className="as-nav">
          <h5>Overview</h5>
          <Link href="/admin" className={is("/admin") ? "on" : ""}><HomeI />Dashboard</Link>
          {GROUPS.map(([g, keys]) => (
            <div key={g}>
              <h5>{g}</h5>
              {keys.map((k) => {
                const Icon = ICONS[k];
                const n = badge(k);
                return (
                  <Link key={k} href={`/admin/${k}`} className={is(`/admin/${k}`) ? "on" : ""}>
                    <Icon />{RESOURCES[k].label}{n ? <span className="as-badge">{n}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}
          <h5>Site</h5>
          <Link href="/admin/settings" className={is("/admin/settings") ? "on" : ""}><SettingsI />Settings</Link>
        </nav>
        <div className="as-foot">
          <Link href="/" target="_blank" className="as-store"><StoreI /><span>View live store<small>Opens in a new tab</small></span><ExternalI width={16} height={16} /></Link>
        </div>
      </aside>
      {open && <div className="admin-scrim" onClick={() => setOpen(false)} />}

      <div className="admin-body">
        <header className="admin-top">
          <button className="at-burger" onClick={() => setOpen(true)} aria-label="Open menu"><MenuI /></button>
          <form className="at-search" onSubmit={search} role="search">
            <SearchI />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, or an order number…" aria-label="Search admin" />
          </form>
          <div className="at-chips">
            <Link href="/admin/orders" className="at-chip"><span className="ic olive"><CartI /></span><span><small>Orders</small><b>{counts ? counts.orders : "–"}</b></span></Link>
            <Link href="/admin/products" className="at-chip"><span className="ic amber"><AlertI /></span><span><small>Low stock</small><b>{counts ? counts.lowStock.length : "–"}</b></span></Link>
            <Link href="/admin/contacts" className="at-chip"><span className="ic rose"><MailI /></span><span><small>Unread</small><b>{counts ? counts.openMessages : "–"}</b></span></Link>
          </div>
          <div className="at-user" ref={menuRef}>
            <button className="at-avatar" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} aria-label="Account menu">
              {initials(me?.name || "Admin")}
            </button>
            {menu && (
              <div className="dropdown" role="menu">
                <div className="at-who"><b>{me?.name || "Admin"}</b><span className="muted small">{me?.email}</span></div>
                <Link href="/admin/settings" role="menuitem"><SettingsI width={16} height={16} /> Settings</Link>
                <Link href="/" target="_blank" role="menuitem"><StoreI width={16} height={16} /> View store</Link>
                <button onClick={logout} role="menuitem"><LogoutI width={16} height={16} /> Log out</button>
              </div>
            )}
          </div>
        </header>
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
