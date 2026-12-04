"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { CalendarIcon, CartIcon, MoreIcon, PinIcon, SearchIcon, TagIcon, UserIcon } from "@/components/Icons";
import { img, inr } from "@/lib/format";

const PLACEHOLDERS = ["Earrings", "Rings", "Birthday hamper", "Gifts for her", "Bracelets", "Keychain"];

export function Logo({ name }) {
  const initials = (name || "HJ").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && w.length > 2).map((w) => w[0]).join("").slice(0, 2) || "HJ";
  return (
    <Link href="/" className="logo" aria-label={`${name} home`}>
      <span className="logo-mark">{initials}</span>
      <span className="logo-text">
        {name}
        <small>JEWELLERY · GIFTS</small>
      </span>
    </Link>
  );
}

function LocationModal({ onClose }) {
  const { pincode, setPincode, notify } = useStore();
  const [value, setValue] = useState(pincode);
  const [error, setError] = useState("");
  const save = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(value)) return setError("Please enter a valid 6-digit pincode.");
    setPincode(value);
    notify(`Delivering to ${value}`);
    onClose();
  };
  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="row between">
          <h3 className="row"><PinIcon /> Let&apos;s Personalize Your Experience!</h3>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="muted small">Find the perfect gifts for you or your loved ones.</p>
        <select className="select field" defaultValue="India" aria-label="Country"><option>India</option></select>
        <input
          className="input"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter pincode"
          value={value}
          onChange={(e) => { setValue(e.target.value.replace(/\D/g, "")); setError(""); }}
          autoFocus
        />
        {error && <p className="small" style={{ color: "var(--danger)" }}>{error}</p>}
        <button className="btn btn-block mt-16" disabled={value.length !== 6}>Confirm</button>
        {pincode && (
          <button type="button" className="link mt-8 small" onClick={() => { setPincode(""); onClose(); }}>Clear location</button>
        )}
      </form>
    </div>
  );
}

function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [ph, setPh] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setPh((i) => (i + 1) % PLACEHOLDERS.length), 2500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) return setItems([]);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setItems(d.items || []))
        .catch(() => {});
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <form className="search" onSubmit={submit} ref={boxRef} role="search">
      <SearchIcon />
      <input
        name="q"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={`Search "${PLACEHOLDERS[ph]}"`}
        aria-label="Search products"
        autoComplete="off"
      />
      {open && items.length > 0 && (
        <div className="suggest">
          {items.map((p) => (
            <Link key={p.slug} href={`/product/${p.slug}`} onClick={() => setOpen(false)}>
              <img src={img(p.image, 100)} alt="" />
              <span className="grow small">{p.title}</span>
              <b className="small">{inr(p.price)}</b>
            </Link>
          ))}
          <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onClick={() => setOpen(false)} className="small" style={{ color: "var(--brand)", fontWeight: 600 }}>
            See all results for “{q.trim()}”
          </Link>
        </div>
      )}
    </form>
  );
}

export default function Header({ settings, menu }) {
  const { user, cart, logout, pincode } = useStore();
  const pathname = usePathname();
  const [showLoc, setShowLoc] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);
  const announcements = settings.announcements || [];
  const [ai, setAi] = useState(0);

  useEffect(() => {
    if (announcements.length < 2) return;
    const t = setInterval(() => setAi((i) => (i + 1) % announcements.length), 4000);
    return () => clearInterval(t);
  }, [announcements.length]);

  useEffect(() => {
    const close = () => setMenuOpen(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const toggle = (name) => (e) => { e.stopPropagation(); setMenuOpen((m) => (m === name ? null : name)); };

  return (
    <>
      {settings.sandboxNotice && <div className="sandbox-strip">{settings.sandboxNotice}</div>}
      {announcements.length > 0 && (
        <div className="announce">
          <button onClick={() => setAi((ai - 1 + announcements.length) % announcements.length)} aria-label="Previous message">‹</button>
          <span>{announcements[ai]}</span>
          <button onClick={() => setAi((ai + 1) % announcements.length)} aria-label="Next message">›</button>
        </div>
      )}
      <header className="header">
        <div className="container header-main">
          <Logo name={settings.siteName} />
          <button className="deliver" onClick={() => setShowLoc(true)}>
            <span style={{ fontSize: 20 }}>🇮🇳</span>
            <div>
              <b>Where to deliver?</b>
              <span className={pincode ? "set" : ""}>{pincode ? `Pincode ${pincode} ✎` : "Location missing ⌄"}</span>
            </div>
          </button>
          <SearchBox />
          <nav className="icons" aria-label="Account and cart">
            <Link href="/reminders" className="icon-btn hide-sm"><CalendarIcon /><span className="lbl">My Reminders</span></Link>
            <Link href="/offers" className="icon-btn hide-sm"><TagIcon /><span className="lbl">Offers</span></Link>
            <Link href="/cart" className="icon-btn" aria-label={`Cart, ${cart.count} items`}>
              <CartIcon />
              {cart.count > 0 && <span className="count-dot">{cart.count}</span>}
              <span className="lbl">Cart</span>
            </Link>
            <div style={{ position: "relative" }}>
              <button className="icon-btn" onClick={toggle("user")} aria-haspopup="menu" aria-expanded={menuOpen === "user"}>
                <UserIcon />
                <span className="lbl">{user ? `Hi ${user.name.split(" ")[0]}` : "Hello Guest"}</span>
              </button>
              {menuOpen === "user" && (
                <div className="dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                  {user ? (
                    <>
                      <Link href="/account" onClick={() => setMenuOpen(null)}>My Account</Link>
                      <Link href="/orders" onClick={() => setMenuOpen(null)}>My Orders</Link>
                      <Link href="/wishlist" onClick={() => setMenuOpen(null)}>My Wishlist</Link>
                      <Link href="/reminders" onClick={() => setMenuOpen(null)}>My Reminders</Link>
                      {user.role === "admin" && <Link href="/admin" onClick={() => setMenuOpen(null)}>Admin Panel</Link>}
                      <button onClick={() => { setMenuOpen(null); logout(); }}>Logout</button>
                    </>
                  ) : (
                    <>
                      <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={() => setMenuOpen(null)}>Login</Link>
                      <Link href={`/register?next=${encodeURIComponent(pathname)}`} onClick={() => setMenuOpen(null)}>Create Account</Link>
                    </>
                  )}
                </div>
              )}
            </div>
            <div style={{ position: "relative" }}>
              <button className="icon-btn" onClick={toggle("more")} aria-haspopup="menu" aria-expanded={menuOpen === "more"}>
                <MoreIcon /><span className="lbl">More</span>
              </button>
              {menuOpen === "more" && (
                <div className="dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                  <Link href="/offers" onClick={() => setMenuOpen(null)}>Offers & Coupons</Link>
                  <Link href="/reminders" onClick={() => setMenuOpen(null)}>My Reminders</Link>
                  <Link href="/pages/about-us" onClick={() => setMenuOpen(null)}>About Us</Link>
                  <Link href="/pages/faq" onClick={() => setMenuOpen(null)}>FAQs</Link>
                  <Link href="/pages/contact-us" onClick={() => setMenuOpen(null)}>Contact Us</Link>
                  <Link href="/orders" onClick={() => setMenuOpen(null)}>Track Order</Link>
                </div>
              )}
            </div>
          </nav>
        </div>
        <nav className="nav" aria-label="Categories">
          <ul>
            <li><Link href="/collections/all" className={pathname === "/collections/all" ? "active" : ""}>All Products</Link></li>
            {menu.map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} className={pathname === `/collections/${c.slug}` ? "active" : ""}>{c.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {showLoc && <LocationModal onClose={() => setShowLoc(false)} />}
    </>
  );
}
