import "./globals.css";

// Every page reads live data from MongoDB on each request; nothing is pre-built from the DB at build time.
export const dynamic = "force-dynamic";

export const metadata = {
  title: { default: "House of Jewels | Jewellery & Gifts", template: "%s | House of Jewels" },
  description: "House of Jewels: jewellery, personalised gifts and hampers for every occasion.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
