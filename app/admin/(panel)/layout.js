import AdminSidebar from "@/components/admin/AdminSidebar";
import { getSettings } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }) {
  const settings = await getSettings();
  return (
    <div className="admin">
      <AdminSidebar siteName={settings.siteName} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
