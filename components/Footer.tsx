import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import "./site-footer.css";

export function Footer({ english = false, recipeCount, catalog = false, section }: {
  english?: boolean; recipeCount?: number; catalog?: boolean; section?: "prices" | "linggo" | "about" | "pantry" | "listahan";
}) {
  const linkHome = catalog || !!section;
  const linkCatalog = section === "prices" || section === "linggo" || section === "about";
  return (
    <footer className="site-footer">
      {(linkHome || recipeCount !== undefined) && (
        <div className="k-wrap">
          <nav id="kitchen-links" className="footer-kitchen" aria-label={english ? "Kitchen pages" : "Mga pahina ng kusina"}>
            <Link href={linkHome ? "/" : "/ulam"} className="footer-recipes">
              <span aria-hidden="true" className="footer-emoji">{linkHome ? "🍚" : "🍲"}</span>
              {linkHome ? (english ? "Today’s menu" : "Murang ulam ngayon") : <span>Lahat ng Ulam <span className="footer-count">({recipeCount})</span></span>}
            </Link>
            <Link href={linkCatalog ? "/ulam" : "/prices"} className="footer-prices" lang="en">
              <span aria-hidden="true" className="footer-emoji">{linkCatalog ? "🍲" : "🛒"}</span> {linkCatalog ? "Browse all recipes" : "See all prices"}
            </Link>
            {section === "pantry" ? <Link href="/ulam"><span aria-hidden="true" className="footer-emoji">🍲</span> All dishes</Link>
              : <Link href="/pantry" lang="en"><span aria-hidden="true" className="footer-emoji">🧺</span> Pantry</Link>}
            {section === "listahan" ? <Link href="/ulam"><span aria-hidden="true" className="footer-emoji">🍲</span> Lahat ng Ulam</Link>
              : <Link href="/listahan"><span aria-hidden="true" className="footer-emoji">📝</span> {section === "pantry" ? "Shopping list" : "Listahan"}</Link>}
            {section === "linggo" ? <Link href="/prices"><span aria-hidden="true" className="footer-emoji">🛒</span> Presyo ngayon</Link>
              : <Link href="/linggo"><span aria-hidden="true" className="footer-emoji">🗓️</span> {section === "pantry" ? "Weekly plan" : "Plano sa linggo"}</Link>}
          </nav>
        </div>
      )}
      <div className="footer-note">
        <div className="k-wrap">
          <div className="footer-community">
            <p className="footer-signature" lang="en">
              <span>Built for the community,</span>{" "}
              <span>Built for people,</span>{" "}
              <em>Built for Filipinos <span className="footer-flag" role="img" aria-label="Philippine flag">🇵🇭</span></em>
            </p>
            <div className="footer-contact">
              <p>{english ? "Have a dish to suggest?" : "May ulam kang gustong ibahagi?"}</p>
              <a href="mailto:chanrylecagara@gmail.com">
                <Mail size={14} aria-hidden="true" /> chanrylecagara@gmail.com
              </a>
              <a href="https://linkedin.com/in/chanrylejay" target="_blank" rel="noopener noreferrer">
                LinkedIn <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="footer-meta">
            <Link href="/about">{english ? "About Ano Ulam?" : "Tungkol sa Ano Ulam?"}</Link>
            <span>{english ? "Prices from" : "Presyo mula sa"}{" "}
              <a href="https://www.da.gov.ph/price-monitoring/" target="_blank" rel="noopener noreferrer">DA Bantay Presyo</a>
            </span>
            <span lang="en">Built by{" "}
              <a href="https://chanryle-cagara.vercel.app" target="_blank" rel="noopener noreferrer">Chanryle Jay Cagara</a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
