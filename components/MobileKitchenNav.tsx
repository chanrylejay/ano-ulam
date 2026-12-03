"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpen, CalendarDays, Check, ChevronRight, CookingPot, Ellipsis, Info, NotebookPen, Refrigerator, Store, X } from "lucide-react";

const mainLinks = [
  { href: "/", label: "Today", Icon: CookingPot },
  { href: "/ulam", label: "Recipes", Icon: BookOpen },
  { href: "/pantry", label: "Pantry", Icon: Refrigerator },
  { href: "/listahan", label: "Listahan", Icon: NotebookPen },
];
const moreLinks = [
  { href: "/prices", label: "Market prices", Icon: Store },
  { href: "/linggo", label: "Weekly plan", Icon: CalendarDays },
  { href: "/about", label: "About Ma, Ano Ulam?", Icon: Info },
];

function Nav({ path }: { path: string }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const dock = window.matchMedia("(width < 40rem), (pointer: coarse) and (max-width: 52rem), (pointer: coarse) and (max-width: 60rem) and (max-height: 30rem)");
    function closeWhenHidden() {
      if (!dock.matches) sheet.current?.close();
    }
    dock.addEventListener("change", closeWhenHidden);
    return () => dock.removeEventListener("change", closeWhenHidden);
  }, [open]);

  return (
    <nav className="kitchen-dock" lang="en" aria-label="Main navigation">
      <div className="dock-inner">
        {mainLinks.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : href === "/ulam" && path.startsWith("/ulam/") ? "location" : undefined}>
            <span className="dock-symbol"><Icon size={20} aria-hidden="true" /></span>{label}
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="kitchen-menu"
          data-current={moreLinks.some(link => link.href === path) || undefined}
          onClick={() => { sheet.current?.showModal(); setOpen(true); }}>
          <span className="dock-symbol"><Ellipsis size={20} aria-hidden="true" /></span>More
        </button>
      </div>
      <dialog ref={sheet} id="kitchen-menu" className="dock-sheet" aria-labelledby="kitchen-menu-title"
        onClose={() => setOpen(false)}
        onClick={event => { if (event.target === sheet.current) sheet.current?.close(); }}>
        <div className="dock-sheet-body">
          <header>
            <h2 id="kitchen-menu-title">More</h2>
            <button type="button" aria-label="Close menu" onClick={() => sheet.current?.close()}><X size={20} aria-hidden="true" /></button>
          </header>
          {moreLinks.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => sheet.current?.close()}>
              <Icon size={20} aria-hidden="true" /><span>{label}</span>
              {path === href ? <Check size={17} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
            </Link>
          ))}
        </div>
      </dialog>
    </nav>
  );
}
export function MobileKitchenNav() {
  const path = usePathname();
  return <Nav key={path} path={path} />;
}
