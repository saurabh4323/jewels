"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/StoreProvider";

const LINKS = [
  ["/account", "My Profile"],
  ["/account/addresses", "Saved Addresses"],
  ["/orders", "My Orders"],
  ["/wishlist", "My Wishlist"],
  ["/reminders", "My Reminders"],
];

export default function AccountShell({ title, children }) {
  const pathname = usePathname();
  const { user, logout } = useStore();
  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / {title}</div>
      <div className="account">
        <aside className="card side" style={{ padding: 10 }}>
          {user && <div style={{ padding: "8px 14px 12px" }}><b>{user.name}</b><div className="small muted">{user.email}</div></div>}
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className={pathname === href ? "on" : ""}>{label}</Link>
          ))}
          <button className="btn btn-ghost btn-block mt-8" onClick={logout}>Logout</button>
        </aside>
        <section>
          <h1 style={{ fontSize: 24, marginBottom: 16 }}>{title}</h1>
          {children}
        </section>
      </div>
    </div>
  );
}
