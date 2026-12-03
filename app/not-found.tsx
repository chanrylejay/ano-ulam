import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import "./not-found.css";

export const metadata: Metadata = {
  title: "Page not found | Ma, Ano Ulam?",
  description: "Return to today’s menu or browse the Filipino recipe collection.",
  robots: { index: false, follow: true },
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return (
    <div className="k-app missing-page" lang="en">
      <header className="missing-mast">
        <div className="k-wrap">
          <Link href="/" aria-label="Ma, Ano Ulam? home">
            <Image src="/ma-ano-ulam-wordmark.webp" width={100} height={50} alt="" loading="eager" unoptimized />
          </Link>
          <span>Error 404</span>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="k-wrap missing-main">
        <div className="missing-panel">
          <Image className="missing-pot" src="/recipe-editor/kaldero.webp" width={152} height={120} alt="" priority unoptimized />
          <div>
            <h1>Page not found</h1>
            <p>This link may have changed, or there may be a typo in the address.</p>
            <div className="missing-actions">
              <Link href="/">Today’s menu <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link href="/ulam">Browse recipes</Link>
            </div>
          </div>
        </div>
      </main>
      <Footer english />
    </div>
  );
}
