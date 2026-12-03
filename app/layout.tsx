import "./globals.css";
import "./kitchen.css";
import "@/components/ui/compact-editor.css";
import { KitchenProvider } from "@/components/Kitchen";
import { MobileKitchenNav } from "@/components/MobileKitchenNav";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...pageMetadata("/", "Ma, Ano Ulam?", "Anong ulam ngayon? Pumili sa araw-araw na menu, tingnan ang mga sangkap na nasa ref at tantiyahin ang gastos sa palengke."),
};

// themeColor moved out of `metadata` here. Next.js 14 deprecated it there and
// printed a warning on every single page of every build; this is where it
// belongs now.
export const viewport: Viewport = {
  themeColor: "#f59e0b",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil">
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-amber-600 focus:text-white focus:rounded-lg focus:outline-none"
        >
          Skip to main content
        </a>
        <KitchenProvider>{children}</KitchenProvider>
        <MobileKitchenNav />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
