"use client";

import { useEffect, useRef, type Ref } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Footer } from "./Footer";
import { PantryEditProvider } from "./PantryQuickEdit";
import { RecipeEditorProvider } from "./PersonalRecipeEditor";
import { ServingsPicker } from "./ServingsPicker";
import { useKitchen } from "./Kitchen";
import { PROTEIN_TABS, type ProteinFilter, type ProteinTab } from "@/lib/protein-tabs";
import { regions, regionalSource } from "@/lib/regions";
import { RECIPES } from "@/lib/recipes";

export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const english = path === "/pantry";
  const { storageError } = useKitchen();
  return (
    <div className="k-app min-h-screen bg-gradient-to-b from-amber-50 to-orange-50" lang={english ? "en" : undefined}>
      {storageError && (
        <p className="k-wrap notice" role="status">
          {english ? "This browser could not save your changes. They are available for this visit." : "Hindi makapag-save sa browser. Dito muna sa bukas na pahina ang mga pagbabago."}
        </p>
      )}
      <RecipeEditorProvider><PantryEditProvider>{children}</PantryEditProvider></RecipeEditorProvider>
      {path !== "/" && path !== "/ulam" && path !== "/linggo" && (
        <nav className="k-wrap bottom-links" aria-label={english ? "More pages" : "Iba pang pahina"}>
          <Link className="big-link from-amber-500 to-orange-500" href="/">
            🍚 {english ? "Today’s cheapest dish" : "Murang ulam ngayon"}
          </Link>
          <div className="more-links">
            {path !== "/pantry" && <Link href="/pantry">🧺 Pantry</Link>}
            {path !== "/listahan" && <Link href="/listahan">📝 {english ? "Shopping list" : "Listahan"}</Link>}
            {path !== "/linggo" && <Link href="/linggo">🗓️ {english ? "Weekly plan" : "Plano sa linggo"}</Link>}
            <Link href="/ulam">🍲 {english ? "All dishes" : "Mga ulam"}</Link>
            <Link href="/prices">🛒 {english ? "Market prices" : "Presyo ngayon"}</Link>
          </div>
        </nav>
      )}
      <Footer english={english} recipeCount={path === "/" ? RECIPES.length : undefined} catalog={path === "/ulam"} section={path === "/linggo" ? "linggo" : undefined} />
    </div>
  );
}

export function ServingSelect() {
  const { band, update } = useKitchen();
  return <ServingsPicker value={band} onChange={(b) => update((h) => ({ ...h, band: b.key }))} />;
}

export function ProteinTabs({
  tabs = PROTEIN_TABS,
  value,
  onChange,
  counts,
  allButtonRef,
}: {
  tabs?: readonly ProteinTab[];
  value: ProteinFilter;
  onChange: (v: ProteinFilter) => void;
  counts?: Partial<Record<ProteinFilter, number>>;
  allButtonRef?: Ref<HTMLButtonElement>;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = row.current;
    const selected = strip?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (!strip || !selected || strip.scrollWidth <= strip.clientWidth) return;
    const bounds = strip.getBoundingClientRect();
    const pill = selected.getBoundingClientRect();
    if (pill.left < bounds.left) strip.scrollLeft += pill.left - bounds.left;
    else if (pill.right > bounds.right) strip.scrollLeft += pill.right - bounds.right;
  }, [value]);

  return (
    <div
      ref={row}
      className="protein-filters scrollbar-hide"
      role="group"
      aria-label="Uri ng ulam"
    >
      {tabs.map((t) => (
        <button
          type="button"
          key={t.key}
          ref={t.key === "lahat" ? allButtonRef : undefined}
          onClick={() => onChange(t.key)}
          aria-pressed={value === t.key}
        >
          {t.key !== "lahat" && t.emoji + " "}{t.label}
          {counts && <span className="ml-1 text-xs">{counts[t.key] ?? 0}</span>}
        </button>
      ))}
    </div>
  );
}

export function DateLabel({ day, short = false, locale = "fil-PH", monthDay = short ? "short" : undefined }: {
  day: string;
  short?: boolean;
  locale?: "fil-PH" | "en-PH";
  monthDay?: "short" | "long";
}) {
  if (!day) return null;
  return (
    <time dateTime={day}>
      {new Intl.DateTimeFormat(locale, {
        year: monthDay ? undefined : "numeric",
        month: monthDay ?? (locale === "en-PH" ? "short" : "long"),
        day: "numeric",
        timeZone: "Asia/Manila",
      }).format(new Date(day + "T00:00:00+08:00"))}
    </time>
  );
}

export function MarketStatus() {
  const { market, error, today, retry } = useKitchen();
  return (
    <p className="market-note">
      {market ? (
        <>
          Presyo ng DA sa {regions[market.region || "ncr"]}
          {market.region && market.region !== "ncr" && (
            <>
              {" "}
              ·{" "}
              <a className="inline-link" href={regionalSource}>
                AnoMura
              </a>
            </>
          )}{" "}
          · <DateLabel day={market.date} />
          {market.date !== today && " · Huling available na tala"}.
        </>
      ) : error ? (
        "Walang makuhang bagong presyo ng DA."
      ) : (
        "Kinukuha ang presyo ng DA…"
      )}{" "}
      May halong tingi at presyong grocery.{" "}
      {error && (
        <button type="button" className="inline-link" onClick={retry}>
          Subukan muli
        </button>
      )}{" "}
      <Link href="/prices" className="inline-link">
        Tingnan ang presyo →
      </Link>
    </p>
  );
}
