"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RESOURCES } from "@/lib/adminConfig";

const GROUPS = [
  ["Catalog", ["products", "collections"]],
  ["Storefront", ["banners", "sections", "offers", "pages"]],
  ["Sales", ["orders", "users", "reviews"]],
  ["Inbox", ["contacts", "subscribers"]],
];

export default function AdminSidebar({ siteName }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };
  const is = (href) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  return (
    <aside className="admin-side">
      <div className="logo-text" style={{ padding: "0 12px 6px" }}>{siteName}<small style={{ color: "#8d9070" }}>ADMIN PANEL</small></div>
      <Link href="/admin" className={is("/admin") ? "on" : ""}>📊 Dashboard</Link>
      {GROUPS.map(([g, keys]) => (
        <div key={g}>
          <h5>{g}</h5>
          {keys.map((k) => (
            <Link key={k} href={`/admin/${k}`} className={is(`/admin/${k}`) ? "on" : ""}>{RESOURCES[k].label}</Link>
          ))}
        </div>
      ))}
      <h5>Site</h5>
      <Link href="/admin/settings" className={is("/admin/settings") ? "on" : ""}>⚙️ Settings & Announcements</Link>
      <Link href="/" target="_blank">↗ View Store</Link>
      <button onClick={logout} className="btn btn-ghost btn-sm btn-block mt-16" style={{ color: "#e8e9d8", borderColor: "#444" }}>Logout</button>
    </aside>
  );
}
