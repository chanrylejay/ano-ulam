import Image from "next/image";
import { Check, Plus, Search, Soup, X } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import { useKitchen } from "@/components/Kitchen";
import { pesos } from "@/lib/basket";
import { dishPhoto } from "@/lib/dish-photos";
import { tripKey } from "@/lib/household";
import { addRecipeToCart, recipeCartState } from "@/lib/shopping-list";

export function MarketDishPicker({ dialogRef, selectedIds }: {
  dialogRef: RefObject<HTMLDialogElement>; selectedIds: Set<string>;
}) {
  const { home, daily, baskets, today, market, update } = useKitchen();
  const [source, setSource] = useState<"Daily menu" | "All recipes">("Daily menu");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const choices = source === "Daily menu" ? daily?.menu ?? [] : baskets
    .filter(b => !b.rows.some(row => home.avoided.includes(row.name))).slice().sort((a, b) => a.name.localeCompare(b.name, "fil"));
  const visible = choices.filter(b => b.name.toLowerCase().includes(query.trim().toLowerCase()));
  const toAdd = pending.filter(id => !selectedIds.has(id));

  async function addDishes() {
    if (saving || !toAdd.length) return;
    setSaving(true);
    try {
      const saved = await update(latest => {
        let next = latest;
        for (const id of toAdd) {
          const basket = baskets.find(b => b.recipeId === id);
          if (basket && !basket.rows.some(r => latest.avoided.includes(r.name))) {
            next = addRecipeToCart(next, today, basket, market?.date ?? "");
          }
        }
        return next;
      }, true);
      if (saved) dialogRef.current?.close();
      else setError("Your changes couldn’t be saved. Try adding the dishes again.");
    } finally { setSaving(false); }
  }

  return <dialog id="market-dish-selector" ref={dialogRef} className="market-dish-picker editor-surface" lang="en" aria-labelledby="choose-market-dishes"
    {...{ closedby: "any" }}
    onClose={() => { setSource("Daily menu"); setQuery(""); setPending([]); setError(""); }}>
    <header className="market-picker-head">
      <h2 id="choose-market-dishes">Add dishes</h2>
      <form method="dialog"><button type="submit" className="market-picker-close" aria-label="Close dish selector"><X size={19} /></button></form>
    </header>
    <div className="market-picker-tools">
      <div className="market-picker-sources" role="group" aria-label="Choose recipes from">
        {(["Daily menu", "All recipes"] as const).map(label =>
          <button key={label} type="button" aria-pressed={source === label} onClick={() => setSource(label)}>{label}</button>)}
      </div>
      <label className="market-search"><Search size={16} aria-hidden="true" />
        <input type="search" ref={search} value={query} aria-label="Search dishes" placeholder="Search dishes" onChange={e => setQuery(e.target.value)} />
      </label>
    </div>
    <ul className="market-picker-list editor-scroll" aria-label={source}>
      {visible.map(b => {
        const photo = dishPhoto(b.recipeId);
        const { rows, priced } = recipeCartState(b, home.trips[tripKey(today, b.recipeId)]);
        const inCart = selectedIds.has(b.recipeId);
        const unavailable = inCart ? "In your cart" : !priced ? "Price needed" : !rows.length ? "Nothing to buy" : "";
        const picked = inCart || toAdd.includes(b.recipeId);
        return <li key={b.recipeId}>
          <label className="market-pick-row" data-unavailable={!!unavailable || undefined} data-picked={picked || undefined}>
            {photo ? <Image src={photo.src} width={42} height={42} alt="" unoptimized /> : <Soup size={26} aria-hidden="true" />}
            <span><strong>{b.name}</strong><small>{unavailable || (b.cents !== null ? pesos(b.cents) + " est." : "")}</small></span>
            <input type="checkbox" aria-label={b.name} checked={picked} disabled={!!unavailable || saving}
              onChange={e => {
                const checked = e.currentTarget.checked;
                setPending(previous => checked ? [...previous, b.recipeId] : previous.filter(id => id !== b.recipeId));
              }} />
          </label>
        </li>;
      })}
    </ul>
    {!visible.length && <div className="market-no-results" role="status"><strong>{query ? "No matching dishes" : "No dishes in this menu"}</strong>
      <button type="button" onClick={() => { setQuery(""); if (!query) setSource("All recipes"); search.current?.focus(); }}>
        {query ? "Clear search" : "Browse all recipes"}
      </button>
    </div>}
    <footer className="editor-footer market-picker-footer">
      <span role="status">{error || (toAdd.length ? toAdd.length + " selected" : "Select dishes to add their ingredients.")}</span>
      <button type="button" className="editor-action" disabled={!toAdd.length || saving} onClick={() => void addDishes()}>
        {toAdd.length ? <Check /> : <Plus />} {toAdd.length > 1 ? "Add " + toAdd.length + " dishes" : "Add dish"}
      </button>
    </footer>
  </dialog>;
}
