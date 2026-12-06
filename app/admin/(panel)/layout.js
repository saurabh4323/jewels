import AdminShell from "@/components/admin/AdminSidebar";
import { getSettings } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }) {
  const settings = await getSettings();
  return <AdminShell siteName={settings.siteName}>{children}</AdminShell>;
}
