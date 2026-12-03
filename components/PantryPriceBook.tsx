"use client";

import { Check, ChevronLeft, MapPin, Search } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { englishUnit, kitchenIngredients, offersFor, showQty, type Need, type Offer } from "@/lib/basket";
import { saveOffer, type Household } from "@/lib/household";
import { matchesIngredient } from "@/lib/meal-finder";
import { englishOfferSource, englishPantryName, everydayIngredients, stickerPath } from "@/lib/pantry-stickers";
import { regions } from "@/lib/regions";
import { useKitchen } from "./Kitchen";

type Field = "size" | "price";
type Pack = { offer: Offer; position: number; count: number };
type Row = { id: string; need: Need; previous?: Pack; label?: string; inputSuffix?: string };
type Draft = Record<Field, string> & { name: string; unit: string; previous?: Pack };
type Entry = Pick<Draft, "name" | "unit" | "previous"> & {
  id: string;
  size: number;
  price: number | null;
};
type Notice = {
  text: string;
  error?: boolean;
  field?: { id: string; key: Field };
};
type MarketScope = Pick<Household, "marketName" | "region">;
type SaveResult =
  | { home: Household; saved: number; removed: number }
  | { home: Household; conflict: "market" }
  | { home: Household; conflict: "changed" | "duplicate" | "market-limit" | "total-limit"; entry: Entry };

const sizePattern = /^(?:\d+(?:[.,]\d{0,3})?|[.,]\d{1,3})$/;
const pricePattern = /^(?:\d+(?:[.,]\d{0,2})?|[.,]\d{1,2})$/;
const maxAmount = 1_000_000;
const noDrafts = new Map<string, Draft>();
const noSavedOffers = { stock: {}, offers: {} };

function amount(value: string, pattern: RegExp) {
  let text = value.trim();
  // The form uses English peso amounts. Also accept decimal commas from mobile keyboards.
  if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(text)) text = text.replaceAll(",", "");
  if (!pattern.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return number >= .01 && number <= maxAmount ? number : null;
}

function cents(price: number) {
  return Math.round(price * 100);
}

function inMarket(offer: Offer, scope: MarketScope) {
  return (offer.market || "NCR") === scope.marketName && (offer.region || "ncr") === scope.region;
}

function samePack(a: Offer, b: Offer) {
  return a.size === b.size && a.source === b.source;
}

function rowsFor(home: Household, need: Need): Row[] {
  const offers = (home.offers[need.name] || []).filter(offer => inMarket(offer, home));
  if (!offers.length) return [{ id: JSON.stringify([need.name]), need }];

  const mixedStalls = new Set(offers.map(offer => offer.source)).size > 1;
  return offers.map((offer, index) => {
    const count = offers.filter(candidate => samePack(candidate, offer)).length;
    const position = offers.slice(0, index).filter(candidate => samePack(candidate, offer)).length;
    const stall = offer.source === "Suki ko" ? "Your stall" : englishOfferSource(offer).trim() || "Unnamed stall";
    const labels = [mixedStalls ? stall : "", count > 1 ? `Pack ${position + 1}` : ""].filter(Boolean);
    return {
      id: JSON.stringify([need.name, offer.source, offer.size, position]),
      need,
      previous: { offer, position, count },
      label: labels.join(" · "),
      inputSuffix: offers.length > 1 ? ", " + [showQty(offer.size, need.unit, "en"), ...labels].join(", ") : "",
    };
  });
}

function initialDraft({ need, previous }: Row): Draft {
  const offer = previous?.offer;
  const size = offer?.size ?? offersFor(need, noSavedOffers, {}, "")[0]?.size ??
    (need.unit === "g" || need.unit === "ml" ? 250 : 1);
  return {
    name: need.name,
    unit: need.unit,
    previous,
    size: String(size),
    price: offer ? String(cents(offer.price) / 100) : "",
  };
}

function enteredSize(draft: Draft) {
  const original = draft.previous?.offer.size;
  return original !== undefined && draft.size === String(original) ? original : amount(draft.size, sizePattern);
}

function addsPack(draft: Draft) {
  const size = enteredSize(draft);
  return draft.previous && size !== null && size !== draft.previous.offer.size;
}

function removesPack(draft: Draft) {
  return !!draft.previous && !draft.price.trim();
}

function pending(draft: Draft) {
  if (!draft.previous) return draft.price.trim().length > 0;
  const savedPrice = cents(draft.previous.offer.price) / 100;
  return enteredSize(draft) !== draft.previous.offer.size ||
    (draft.price !== String(savedPrice) && amount(draft.price, pricePattern) !== savedPrice);
}

function sameSavedPrice(a: Offer, b: Offer) {
  return a.date === b.date && a.price === b.price && a.label === b.label && a.url === b.url && a.perKg === b.perKg;
}

function applyPriceEntries(home: Household, scope: MarketScope, entries: Entry[], day: string): SaveResult {
  if (home.marketName !== scope.marketName || home.region !== scope.region) {
    return { home, conflict: "market" };
  }
  const catalog = kitchenIngredients(home);
  const planned = new Map<string, (Offer | null)[]>();
  let next = home;
  let saved = 0;
  let removed = 0;
  // Resolve removals first so a batch can clear one pack and add another at capacity.
  const ordered = [...entries.filter(entry => entry.price === null), ...entries.filter(entry => entry.price !== null)];
  for (const entry of ordered) {
    const { name, unit, size, price, previous } = entry;
    if (catalog.get(name)?.unit !== unit) return { home, conflict: "changed", entry };
    const original = home.offers[name] || [];
    const all = planned.get(name) ?? original.slice();
    const source = previous?.offer.source ?? "Suki ko";
    const adding = !previous || size !== previous.offer.size;
    let replaceAt: number | undefined;
    if (previous) {
      const matches = original.flatMap((offer, index) =>
        inMarket(offer, home) && samePack(offer, previous.offer) ? [{ offer, index }] : [],
      );
      const target = matches[previous.position];
      if (price === null && previous.count === 1 && matches.length === 0) continue;
      if (!target || matches.length !== previous.count) return { home, conflict: "changed", entry };
      if (price !== null && !adding && cents(target.offer.price) === cents(price)) continue;
      if (!sameSavedPrice(target.offer, previous.offer)) return { home, conflict: "changed", entry };
      if (price === null) {
        all[target.index] = null;
        planned.set(name, all);
        removed += 1;
        continue;
      }
      if (!adding) replaceAt = target.index;
    }
    if (price === null) return { home, conflict: "changed", entry };
    if (adding) {
      const retained = all.filter((offer): offer is Offer => offer !== null);
      const local = retained.filter(offer => inMarket(offer, home));
      if (!previous && local.length) {
        // A retry can already have the new price. Other new local offers make this empty row stale.
        if (local.some(offer => offer.source === source && offer.size === size && cents(offer.price) === cents(price))) continue;
        return { home, conflict: "changed", entry };
      }
      if (local.some(offer => offer.source === source && offer.size === size)) return { home, conflict: "duplicate", entry };
      if (local.length >= 4) return { home, conflict: "market-limit", entry };
      // readHome retains up to 60 offers per ingredient across all markets.
      if (retained.length >= 60) return { home, conflict: "total-limit", entry };
    }

    const updated = saveOffer(next, name, size, price, source, day);
    if (updated === next) return { home, conflict: "changed", entry };
    const quote = updated.offers[name][updated.offers[name].length - 1];
    // Keep the validated quote and history from saveOffer, while preserving other legacy packs and row order.
    if (replaceAt === undefined) all.push(quote);
    else all[replaceAt] = { ...original[replaceAt], ...quote };
    planned.set(name, all);
    next = updated;
    saved += 1;
  }
  if (!planned.size) return { home, saved, removed };
  const offers = { ...home.offers };
  planned.forEach((packs, name) => { offers[name] = packs.filter((offer): offer is Offer => offer !== null); });
  return { home: { ...next, offers }, saved, removed };
}

const fieldName = (id: string, key: Field) => `${id} ${key}`;

function focusField(form: HTMLFormElement | null, id: string, key: Field, select = false) {
  const input = form?.elements.namedItem(fieldName(id, key));
  if (!(input instanceof HTMLInputElement)) return;
  input.focus();
  if (select) input.select();
}

export function PantryPriceBook({ active, dialogRef, initialIngredient, onDismiss }: {
  active: boolean;
  dialogRef: RefObject<HTMLDialogElement>;
  initialIngredient: string | null;
  onDismiss: () => void;
}) {
  const { home, ingredientCatalog, pantryReady, storageError, today, update } = useKitchen();
  const form = useRef<HTMLFormElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const writeInProgress = useRef(false);
  const [typedQuery, setQuery] = useState<string | null>(null);
  const [books, setBooks] = useState<Record<string, Map<string, Draft>>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);

  const scope = JSON.stringify([home.region, home.marketName]);
  const drafts = books[scope] ?? noDrafts;
  const changes = Array.from(drafts).filter(([, draft]) => pending(draft));
  const regionName = regions[home.region];
  const marketLabel = home.marketName === regionName ? regionName : `${home.marketName} · ${regionName}`;
  const ingredientList = useMemo(() => {
    if (!active) return [];
    const rest = Array.from(ingredientCatalog.keys()).filter(name => !everydayIngredients.includes(name));
    rest.sort((a, b) => a.localeCompare(b, "fil"));
    return [...everydayIngredients, ...rest].flatMap(name => {
      const need = ingredientCatalog.get(name);
      return need ? [need] : [];
    });
  }, [active, ingredientCatalog]);
  const query = typedQuery ?? initialIngredient ?? "";
  const search = query.trim().toLowerCase();
  const matchingIngredients = search ? ingredientList.filter(need =>
    matchesIngredient(need, search) || englishPantryName(need.name).toLowerCase().includes(search),
  ) : ingredientList;
  const visible = matchingIngredients.flatMap(need => rowsFor(home, need));

  useEffect(() => {
    if (!notice?.field || !dialogRef.current?.open) return;
    focusField(form.current, notice.field.id, notice.field.key);
  }, [dialogRef, notice]);

  function setField(id: string, base: Draft, key: Field, value: string) {
    setBooks(all => {
      const next = new Map(all[scope]);
      next.set(id, { ...(next.get(id) ?? base), [key]: value });
      return { ...all, [scope]: next };
    });
    setNotice(current => current?.field && current.field.id !== id ? current : null);
  }

  function clearDrafts(ids: string[]) {
    setBooks(all => {
      const next = new Map(all[scope]);
      ids.forEach(id => next.delete(id));
      return { ...all, [scope]: next };
    });
  }

  function rejectField(id: string, key: Field, text: string) {
    if (!visible.some(row => row.id === id)) setQuery("");
    setNotice({ text, error: true, field: { id, key } });
  }

  function reportChangedRow(id: string, name: string) {
    clearDrafts([id]);
    if (!visible.some(row => row.need.name === name)) setQuery("");
    setNotice({ text: `${name} changed. Review its saved prices and retry that change.`, error: true });
  }

  function onEntryKey(event: KeyboardEvent<HTMLInputElement>, index: number, key: Field) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (key === "size") {
      focusField(form.current, visible[index].id, "price", true);
    } else if (visible[index + 1]) {
      focusField(form.current, visible[index + 1].id, "price", true);
    } else {
      saveButton.current?.focus();
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pantryReady || !today || writeInProgress.current || !changes.length) return;

    const entries: Entry[] = [];
    for (const [id, draft] of changes) {
      const { name, unit, previous } = draft;
      if (previous && removesPack(draft)) {
        entries.push({ id, name, unit, previous, size: previous.offer.size, price: null });
        continue;
      }
      const size = enteredSize(draft);
      const price = amount(draft.price, pricePattern);
      if (size === null || price === null) {
        const need = ingredientCatalog.get(name);
        if (!need || !rowsFor(home, need).some(row => row.id === id)) {
          reportChangedRow(id, name);
          return;
        }
        const key = size === null ? "size" : "price";
        rejectField(id, key, size === null
          ? `${name} needs a quantity from 0.01 to 1,000,000, with up to 3 decimal places.`
          : `${name} needs a price from ₱0.01 to ₱1,000,000, with up to 2 decimal places.`);
        return;
      }
      entries.push({ id, name, unit, previous, size, price: cents(price) / 100 });
    }

    writeInProgress.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const outcome: { result?: SaveResult } = {};
      const persisted = await update(current => {
        const result = applyPriceEntries(current, home, entries, today);
        outcome.result = result;
        return result.home;
      }, true);
      if (!persisted || !outcome.result) {
        setNotice({ text: "Browser storage is unavailable. Your entries are still here.", error: true });
      } else if ("conflict" in outcome.result) {
        const result = outcome.result;
        if (result.conflict === "market") {
          setNotice({ text: "Your market changed. Switch back to save these entries.", error: true });
        } else if (result.conflict === "changed") {
          reportChangedRow(result.entry.id, result.entry.name);
        } else {
          const { id, name } = result.entry;
          const messages = {
            duplicate: `${name} already has that pack size from this stall. Edit its price on that row or choose a different quantity.`,
            "market-limit": `${name} has reached its pack limit in this market. Keep a saved quantity to update its price.`,
            "total-limit": `${name} has reached its pack limit across your markets. Keep a saved quantity to update its price.`,
          };
          rejectField(id, "size", messages[result.conflict]);
        }
      } else {
        const completed = Array.from(drafts).filter(([, draft]) => draft.previous || pending(draft));
        clearDrafts(completed.map(([id]) => id));
        const { saved, removed } = outcome.result;
        setNotice({ text: removed && saved ? `${saved} saved, ${removed} removed.` :
          removed === 1 ? "1 price removed." :
          removed > 1 ? `${removed} prices removed.` :
          saved === 1 ? "1 price saved." :
          saved > 1 ? `${saved} prices saved.` : "These changes are already saved." });
      }
    } catch {
      setNotice({ text: "Couldn’t save your prices. Your entries are still here.", error: true });
    } finally {
      writeInProgress.current = false;
      setSaving(false);
    }
  }

  const removals = changes.filter(([, draft]) => removesPack(draft)).length;
  const status = notice?.text || (saving ? "Saving prices…" :
    removals > 0 && removals === changes.length ? `${removals} ${removals === 1 ? "price" : "prices"} to remove` :
    removals > 0 ? `${changes.length} changes, including ${removals} ${removals === 1 ? "removal" : "removals"}` :
    changes.length === 1 && addsPack(changes[0][1]) ? "1 new pack price to save" :
    changes.length === 1 ? "1 price to save" :
    changes.length > 1 ? `${changes.length} prices to save` :
    storageError ? "Browser storage is unavailable." : "");
  const saveUnavailable = saving || !pantryReady || !today || !changes.length;

  return (
    <dialog id="pantry-price-book" ref={dialogRef} className="editor-surface price-book-dialog" lang="en"
      aria-labelledby="price-book-title" aria-describedby="price-book-market"
      onCancel={event => { if (writeInProgress.current) event.preventDefault(); }}
      onClose={() => {
        setQuery(null);
        setNotice(null);
        const unused = Array.from(drafts).filter(([, draft]) => !pending(draft));
        if (unused.length) clearDrafts(unused.map(([id]) => id));
        if (list.current) list.current.scrollTop = 0;
        onDismiss();
      }}>
      <header className="price-book-heading">
        <h2 id="price-book-title" className="editor-title">Your ingredient prices</h2>
        <form method="dialog">
          <button type="submit" className="pantry-panel-back" disabled={saving}
            aria-label={initialIngredient === null ? "Back to Kitchen Settings" : "Back to pantry"}>
            <ChevronLeft size={16} aria-hidden="true" /> Back
          </button>
        </form>
      </header>

      <form role="search" className="editor-toolbar price-book-search" onSubmit={event => event.preventDefault()}>
        <label>
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search ingredients</span>
          <input type="search" name="ingredient" placeholder="Search ingredients" value={query}
            autoComplete="off" autoCapitalize="none" spellCheck={false} aria-controls="price-book-ingredients"
            onChange={event => {
              setQuery(event.target.value);
              if (list.current) list.current.scrollTop = 0;
            }} />
        </label>
        <p className="price-book-market" id="price-book-market" title={marketLabel}>
          <MapPin size={15} aria-hidden="true" /><span>{marketLabel}</span>
        </p>
      </form>

      <form ref={form} className="price-book-form" aria-labelledby="price-book-title" onSubmit={save}>
        <div className="editor-scroll price-book-scroll" ref={list}>
          {visible.length > 0 && <div className="price-book-columns" aria-hidden="true">
            <span>Ingredient</span><span>Pack size</span><span>Pack price</span>
          </div>}
          <ul id="price-book-ingredients" className="editor-rows price-book-ingredients" role="list">
            {visible.map((row, index) => {
              const { id, need, inputSuffix = "" } = row;
              const { name, unit } = need;
              const draft = drafts.get(id) ?? initialDraft(row);
              const actionLabel = removesPack(draft) ? "Remove on save" : addsPack(draft) ? "New pack" : "";
              const label = [row.label, actionLabel].filter(Boolean).join(" · ");
              const unitLabel = unit === "g" ? "grams" : unit === "ml" ? "milliliters" : englishUnit(unit);
              const error = notice?.field?.id === id ? notice.field.key : undefined;
              return (
                <li className="price-book-row" data-pending={pending(draft) || undefined} key={id}>
                  <div className="editor-item price-book-ingredient">
                    <Image src={stickerPath(name)} alt="" width={24} height={24} unoptimized />
                    <span>{name}{label && <> <small className="price-book-pack-label">{label}</small></>}</span>
                  </div>
                  <label className="editor-number price-book-size" data-invalid={error === "size" || undefined}>
                    <span className="sr-only">{name} quantity in {unitLabel}{inputSuffix}</span>
                    <input name={fieldName(id, "size")} inputMode="decimal" maxLength={12}
                      autoComplete="off" enterKeyHint="next" value={draft.size} disabled={!pantryReady || saving}
                      aria-invalid={error === "size" || undefined}
                      aria-describedby={error === "size" ? "price-book-status" : undefined}
                      onChange={event => setField(id, draft, "size", event.target.value)}
                      onKeyDown={event => onEntryKey(event, index, "size")} />
                    <span className="editor-unit" aria-hidden="true">{unit}</span>
                  </label>
                  <label className="editor-number price-book-pesos" data-invalid={error === "price" || undefined}>
                    <span className="sr-only">{name} price in pesos{inputSuffix}</span>
                    <span className="price-book-currency" aria-hidden="true">₱</span>
                    <input name={fieldName(id, "price")} inputMode="decimal" maxLength={12}
                      autoComplete="off" enterKeyHint="next" value={draft.price} disabled={!pantryReady || saving}
                      aria-invalid={error === "price" || undefined}
                      aria-describedby={error === "price" ? "price-book-status" : undefined}
                      onChange={event => setField(id, draft, "price", event.target.value)}
                      onKeyDown={event => onEntryKey(event, index, "price")} />
                  </label>
                </li>
              );
            })}
          </ul>
          {active && visible.length === 0 && <p className="price-book-empty">No ingredients match your search.</p>}
        </div>

        <footer className="editor-footer price-book-footer">
          <p id="price-book-status" role="status" data-error={notice?.error || undefined}>{status}</p>
          <button ref={saveButton} className="editor-action" type="submit" aria-disabled={saveUnavailable}>
            <Check size={17} aria-hidden="true" /> {saving ? "Saving…" : "Save prices"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
