import { StoreProvider } from "@/components/StoreProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getLayoutData } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }) {
  const { settings, menu, pages } = await getLayoutData();
  return (
    <StoreProvider>
      <Header settings={settings} menu={menu} />
      <main>{children}</main>
      <Footer settings={settings} pages={pages} menu={menu} />
    </StoreProvider>
  );
}
