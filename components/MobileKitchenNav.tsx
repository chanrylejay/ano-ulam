"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CookingPot, Menu, NotebookPen, ShoppingBasket } from "lucide-react";

const mainLinks = [
  { href: "/", label: "Ngayon", englishLabel: "Today", Icon: CookingPot },
  { href: "/pantry", label: "Pantry", englishLabel: "Pantry", Icon: ShoppingBasket },
  { href: "/listahan", label: "Listahan", englishLabel: "Shopping list", Icon: NotebookPen },
];
const moreLinks = [
  { href: "/linggo", label: "Plano sa linggo", englishLabel: "Weekly plan" },
  { href: "/ulam", label: "Lahat ng ulam", englishLabel: "All dishes" },
  { href: "/prices", label: "Presyo ngayon", englishLabel: "Market prices" },
  { href: "/about", label: "Tungkol sa Ano Ulam", englishLabel: "About Ano Ulam" },
];

function Nav({ path }: { path: string }) {
  const english = path === "/pantry";
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!area.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <nav className="kitchen-dock" lang={english ? "en" : undefined} aria-label={english ? "Main navigation" : "Pangunahing pahina"}>
      <div className="dock-inner">
        {mainLinks.map(({ href, label, englishLabel, Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
            <Icon size={20} aria-hidden="true" />
            {english ? englishLabel : label}
          </Link>
        ))}
        <div
          className="dock-more"
          ref={area}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
          }}
        >
          <button
            type="button"
            ref={trigger}
            aria-expanded={open}
            aria-controls="kitchen-menu"
            data-current={moreLinks.some((l) => l.href === path) || undefined}
            onClick={() => setOpen(!open)}
          >
            <Menu size={20} aria-hidden="true" />
            {english ? "More" : "Iba pa"}
          </button>
          <div id="kitchen-menu" hidden={!open}>
            {moreLinks.map(({ href, label, englishLabel }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {english ? englishLabel : label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
export function MobileKitchenNav() {
  const path = usePathname();
  return <Nav key={path} path={path} />;
}
