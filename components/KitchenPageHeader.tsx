import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./kitchen-pages.css";

export function KitchenPageHeader({ title, detail, art, variant = "dishes" }: {
  title: ReactNode;
  detail?: ReactNode;
  art: ReactNode;
  variant?: "dishes" | "ingredients" | "plate" | "pot";
}) {
  return (
    <header className="kitchen-page-cover">
      <div className="k-wrap kitchen-page-mast">
        <div className="kitchen-page-intro">
          <Link className="kitchen-page-home" href="/"><ArrowLeft size={16} aria-hidden="true" /> Home</Link>
          <h1>{title}</h1>
          {detail && <p className="kitchen-page-date">{detail}</p>}
        </div>
        <div aria-hidden="true" className={variant === "dishes" ? "kitchen-page-cover-art" : "kitchen-page-art " + variant}>
          {art}
        </div>
      </div>
    </header>
  );
}
