import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { BoxI, ClipboardI, ImageI } from "@/components/admin/AdminIcons";
import { getSettings } from "@/lib/catalog";

export const metadata = { title: "Admin Login" };

export default async function AdminLogin() {
  const settings = await getSettings();
  const initials = String(settings.siteName || "A").split(/\s+/).filter((w) => /^[A-Z0-9]/.test(w)).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "A";
  return (
    <div className="admin-login">
      <aside className="al-art">
        <div className="row"><span className="logo-mark">{initials}</span><b style={{ fontSize: 18 }}>{settings.siteName}</b></div>
        <div>
          <h2>Run your store from one calm place.</h2>
          <p>Products, banners, offers and orders, all in the admin panel.</p>
          <ul>
            <li><BoxI />Manage the catalog and stock</li>
            <li><ImageI />Change banners and home sections</li>
            <li><ClipboardI />Confirm and ship orders</li>
          </ul>
        </div>
        <span className="small" style={{ opacity: 0.6 }}>Admin access only</span>
      </aside>
      <div className="al-form">
        <Suspense>
          <AuthForm mode="login" admin />
        </Suspense>
      </div>
    </div>
  );
}
