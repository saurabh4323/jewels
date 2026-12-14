"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import {
  BagIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, HeartIcon, MenuIcon, PinIcon, SearchIcon, UserIcon,
} from "@/components/Icons";
import { img, inr } from "@/lib/format";

const PLACEHOLDERS = ["Earrings", "Rings", "Birthday hamper", "Gifts for her", "Bracelets", "Keychain"];
const NAV_VISIBLE = 7; // categories shown in the menu row; the rest go under "More"

export function Logo({ name }) {
  return (
    <Link href="/" className="logo" aria-label={`${name} home`}>
      <img className="logo-mark-img" src="/logo-mark.png" alt="" width="252" height="240" />
      <span className="logo-word">
        <img src="/logo-word.png" alt={name} width="553" height="120" />
        <small>Jewelry</small>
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
          <h3 className="row"><PinIcon /> Where should we deliver?</h3>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close"><CloseIcon width={16} height={16} /></button>
        </div>
        <p className="muted small">Enter your pincode to see delivery dates for your area.</p>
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

function SearchBox({ autoFocus = false, onDone }) {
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

  const done = () => { setOpen(false); onDone?.(); };
  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    done();
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <form className="search" onSubmit={submit} ref={boxRef} role="search">
      <SearchIcon width={18} height={18} />
      <input
        name="q"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={`Search "${PLACEHOLDERS[ph]}"`}
        aria-label="Search products"
        autoComplete="off"
        autoFocus={autoFocus}
      />
      {open && items.length > 0 && (
        <div className="suggest">
          {items.map((p) => (
            <Link key={p.slug} href={`/product/${p.slug}`} onClick={done}>
              <img src={img(p.image, 100)} alt="" />
              <span className="grow small">{p.title}</span>
              <b className="small">{inr(p.price)}</b>
            </Link>
          ))}
          <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onClick={done} className="suggest-all">
            See all results for “{q.trim()}”
          </Link>
        </div>
      )}
    </form>
  );
}

export default function Header({ settings, menu }) {
  const { user, cart, wishlist, logout, pincode } = useStore();
  const pathname = usePathname();
  const [showLoc, setShowLoc] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const announcements = settings.announcements || [];
  const [ai, setAi] = useState(0);

  useEffect(() => {
    if (announcements.length < 2) return;
    const t = setInterval(() => setAi((i) => (i + 1) % announcements.length), 4500);
    return () => clearInterval(t);
  }, [announcements.length]);

  useEffect(() => {
    // React's own listener also sits on `document`, so stopPropagation can't shield the toggle
    // buttons from this one: ignore clicks inside a menu instead.
    const close = (e) => { if (!e.target.closest?.(".h-menu-wrap")) setMenuOpen(null); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setDrawer(false); setMobileSearch(false); setMenuOpen(null); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);

  const toggle = (name) => (e) => { e.stopPropagation(); setMenuOpen((m) => (m === name ? null : name)); };
  const active = (href) => pathname === href;
  const shown = menu.slice(0, NAV_VISIBLE);
  const extra = menu.slice(NAV_VISIBLE);
  const close = () => setMenuOpen(null);

  return (
    <>
      {settings.sandboxNotice && <div className="sandbox-strip">{settings.sandboxNotice}</div>}
      {announcements.length > 0 && (
        <div className="announce">
          {announcements.length > 1 && <button onClick={() => setAi((ai - 1 + announcements.length) % announcements.length)} aria-label="Previous message"><ChevronLeftIcon width={14} height={14} /></button>}
          <span key={ai} className="announce-msg">{announcements[ai]}</span>
          {announcements.length > 1 && <button onClick={() => setAi((ai + 1) % announcements.length)} aria-label="Next message"><ChevronRightIcon width={14} height={14} /></button>}
        </div>
      )}
      <header className={`header ${scrolled ? "scrolled" : ""}`}>
        <div className="container header-main">
          <div className="h-left">
            <button className="h-icon only-sm" onClick={() => setDrawer(true)} aria-label="Open menu"><MenuIcon /></button>
            <Logo name={settings.siteName} />
          </div>

          <div className="h-mid only-lg">
            <SearchBox />
            <button className="deliver" onClick={() => setShowLoc(true)}>
              <PinIcon width={17} height={17} />
              <span>{pincode ? <>Deliver to <b>{pincode}</b></> : "Set delivery pincode"}</span>
            </button>
          </div>

          <nav className="h-right" aria-label="Account and cart">
            <button className="h-icon only-sm" onClick={() => setMobileSearch((s) => !s)} aria-label="Search" aria-expanded={mobileSearch}><SearchIcon width={21} height={21} /></button>
            <div className="h-menu-wrap">
              <button className="h-icon" onClick={toggle("user")} aria-haspopup="menu" aria-expanded={menuOpen === "user"} aria-label="Account">
                <UserIcon width={22} height={22} />
              </button>
              {menuOpen === "user" && (
                <div className="dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                  <div className="dd-head">{user ? <>Hi, <b>{user.name.split(" ")[0]}</b></> : <>Welcome</>}</div>
                  {user ? (
                    <>
                      <Link href="/account" onClick={close}>My Account</Link>
                      <Link href="/orders" onClick={close}>My Orders</Link>
                      <Link href="/wishlist" onClick={close}>My Wishlist</Link>
                      <Link href="/reminders" onClick={close}>My Reminders</Link>
                      {user.role === "admin" && <Link href="/admin" onClick={close}>Admin Panel</Link>}
                      <button onClick={() => { close(); logout(); }}>Log out</button>
                    </>
                  ) : (
                    <>
                      <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={close}>Log in</Link>
                      <Link href={`/register?next=${encodeURIComponent(pathname)}`} onClick={close}>Create account</Link>
                      <Link href="/orders" onClick={close}>Track order</Link>
                    </>
                  )}
                </div>
              )}
            </div>
            <Link href="/wishlist" className="h-icon hide-xs" aria-label={`Wishlist, ${wishlist.length} items`}>
              <HeartIcon width={22} height={22} />
              {wishlist.length > 0 && <span className="count-dot">{wishlist.length}</span>}
            </Link>
            <Link href="/cart" className="h-icon" aria-label={`Cart, ${cart.count} items`}>
              <BagIcon width={22} height={22} />
              {cart.count > 0 && <span key={cart.count} className="count-dot pop">{cart.count}</span>}
            </Link>
          </nav>
        </div>

        {mobileSearch && <div className="container m-search only-sm"><SearchBox autoFocus onDone={() => setMobileSearch(false)} /></div>}

        <nav className="nav only-lg" aria-label="Categories">
          <ul>
            <li><Link href="/collections/all" className={active("/collections/all") ? "active" : ""}>Shop All</Link></li>
            {shown.map((c) => (
              <li key={c.slug}><Link href={`/collections/${c.slug}`} className={active(`/collections/${c.slug}`) ? "active" : ""}>{c.title}</Link></li>
            ))}
            {extra.length > 0 && (
              <li className="h-menu-wrap">
                <button className={`nav-more ${extra.some((c) => active(`/collections/${c.slug}`)) ? "active" : ""}`} onClick={toggle("more")} aria-haspopup="menu" aria-expanded={menuOpen === "more"}>
                  More <ChevronDownIcon width={14} height={14} />
                </button>
                {menuOpen === "more" && (
                  <div className="dropdown nav-dd" role="menu" onClick={(e) => e.stopPropagation()}>
                    {extra.map((c) => <Link key={c.slug} href={`/collections/${c.slug}`} onClick={close}>{c.title}</Link>)}
                  </div>
                )}
              </li>
            )}
            <li><Link href="/offers" className={`nav-offers ${active("/offers") ? "active" : ""}`}>Offers</Link></li>
          </ul>
        </nav>
      </header>

      <div className={`drawer-scrim ${drawer ? "open" : ""}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className={`drawer ${drawer ? "open" : ""}`} aria-label="Menu" aria-hidden={!drawer}>
        <div className="drawer-head">
          <Logo name={settings.siteName} />
          <button className="h-icon" onClick={() => setDrawer(false)} aria-label="Close menu"><CloseIcon /></button>
        </div>
        <button className="drawer-deliver" onClick={() => { setDrawer(false); setShowLoc(true); }}>
          <PinIcon width={18} height={18} />{pincode ? <>Delivering to <b>{pincode}</b></> : "Set delivery pincode"}
        </button>
        <nav className="drawer-nav">
          <small className="eyebrow">Shop</small>
          <Link href="/collections/all">Shop All</Link>
          {menu.map((c) => <Link key={c.slug} href={`/collections/${c.slug}`} className={active(`/collections/${c.slug}`) ? "active" : ""}>{c.title}</Link>)}
          <small className="eyebrow">More</small>
          <Link href="/offers">Offers &amp; Coupons</Link>
          <Link href="/reminders">My Reminders</Link>
          <Link href="/wishlist">Wishlist</Link>
          <Link href="/orders">Track Order</Link>
          <Link href="/pages/contact-us">Contact Us</Link>
        </nav>
        <div className="drawer-foot">
          {user ? <Link href="/account" className="btn-line block">My Account</Link> : <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="btn-line block">Log in</Link>}
        </div>
      </aside>
      {showLoc && <LocationModal onClose={() => setShowLoc(false)} />}
    </>
  );
}
