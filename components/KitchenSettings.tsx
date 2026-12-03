"use client";

import Image from "next/image";
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Leaf, MapPin, Search, ShoppingCart, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type RefObject } from "react";
import { useKitchen } from "./Kitchen";
import { AvoidIngredients } from "./MarketPreferences";
import { isRegion, regions, type Region } from "@/lib/regions";
import { SERVING_BANDS } from "@/lib/servings";
import { cartMotionEnabled, setCartMotion, subscribeCartMotion } from "@/app/listahan/cart-motion";

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom;
}

function MarketRegion({ onSelect }: { onSelect: () => void }) {
  const { home, update } = useKitchen();
  const [query, setQuery] = useState("");
  const names = new Map((Object.keys(regions) as Region[]).map(region => [region, new Set<string>([regions[region]])]));
  names.get(home.region)?.add(home.marketName);
  // Previously saved stall prices and targets still belong to their named markets.
  for (const entry of [...Object.values(home.offers).flat(), ...Object.values(home.targets)]) {
    const region = entry.region || "ncr";
    if (isRegion(region) && entry.market) names.get(region)?.add(entry.market);
  }
  const options = Array.from(names).flatMap(([region, markets]) =>
    Array.from(markets, market => ({
      region, market,
      label: market !== regions[region] ? market : region === "ncr" ? "Metro Manila (NCR)" : market,
    })),
  ).filter(({ region, label }) => (label + " " + regions[region]).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="kitchen-region">
      <label className="kitchen-region-search">
        <Search size={16} aria-hidden="true" /><span className="sr-only">Find your market region</span>
        <input type="search" autoComplete="off" placeholder="Find your region" value={query}
          onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="kitchen-region-options" role="group" aria-label="Market regions">
        {options.map(({ region, market, label }) => {
          const selected = region === home.region && market === home.marketName;
          return <button key={region + "/" + market} type="button" aria-pressed={selected}
            onClick={() => {
              if (!selected) void update(h => ({ ...h, region, marketName: market }));
              onSelect();
            }}>
            <span>{label}{market !== regions[region] && <small>{regions[region]}</small>}</span>
            {selected && <Check size={15} aria-hidden="true" />}
          </button>;
        })}
        {!options.length && <p>No matching region. Try another name.</p>}
      </div>
    </div>
  );
}

type Picker = "region" | "avoid";

function KitchenPicker({ kind, count, onDismiss }: { kind: Picker; count: number; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const region = kind === "region";
  const title = region ? "Market region" : "Ingredients to avoid";
  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} id="kitchen-picker" className="kitchen-settings-dialog kitchen-picker-dialog"
      aria-labelledby="kitchen-picker-title" {...{ closedby: "any" }} onClose={onDismiss}
      onPointerDown={event => {
        if (!("closedBy" in HTMLDialogElement.prototype)) backdropPress.current = isBackdrop(event);
      }}
      onClick={event => {
        if (backdropPress.current && isBackdrop(event)) event.currentTarget.close();
        backdropPress.current = false;
      }}>
      <header className="kitchen-picker-head">
        <h2 id="kitchen-picker-title" tabIndex={-1}>{title}</h2>
        <form method="dialog">
          <button type="submit" className="pantry-panel-back" aria-label="Back to Kitchen Settings">
            <ChevronLeft size={16} aria-hidden="true" /> Back
          </button>
        </form>
      </header>
      <div className="kitchen-picker-body">
        {region ? <MarketRegion onSelect={() => dialog.current?.close()} /> : <AvoidIngredients />}
      </div>
      {!region && <footer className="kitchen-settings-footer">
        <p>{count ? count + " selected" : "None selected"}</p>
        <form method="dialog"><button type="submit"><Check size={16} aria-hidden="true" /> Done</button></form>
      </footer>}
    </dialog>
  );
}

export function KitchenSettings({ dialogRef, priceBookOpen, onRecordPrices }: {
  dialogRef: RefObject<HTMLDialogElement>;
  priceBookOpen: boolean;
  onRecordPrices: (opener: HTMLButtonElement) => void;
}) {
  const { home, band, pantryReady, update, storageError } = useKitchen();
  const animateCart = useSyncExternalStore(subscribeCartMotion, cartMotionEnabled, () => false);
  const [picker, setPicker] = useState<Picker | null>(null);
  const avoidCount = home.avoidPreferences
    ? home.avoidPreferences.groups.length + home.avoidPreferences.ingredients.length : home.avoided.length;
  const backdropPress = useRef(false);
  function openPicker(event: MouseEvent<HTMLButtonElement>, next: Picker) {
    event.currentTarget.focus({ preventScroll: true });
    setPicker(next);
  }

  return (<>
    <dialog id="kitchen-settings" ref={dialogRef} className="kitchen-settings-dialog"
      data-covered={Boolean(picker || priceBookOpen) || undefined}
      aria-labelledby="kitchen-settings-title" aria-describedby="kitchen-settings-intro"
      {...{ closedby: "any" }}
      onPointerDown={event => {
        if (!("closedBy" in HTMLDialogElement.prototype)) backdropPress.current = isBackdrop(event);
      }}
      onClick={event => {
        if (backdropPress.current && isBackdrop(event)) event.currentTarget.close();
        backdropPress.current = false;
      }}>
      <header className="kitchen-settings-welcome">
        <h2 tabIndex={-1}>
          <span>You found </span>
          <strong id="kitchen-settings-title">Kitchen <em>Settings<span aria-hidden="true">!</span></em></strong>
        </h2>
        <p id="kitchen-settings-intro">Tell us who you cook for, where you shop, and which ingredients to skip.</p>
        <Image className="kitchen-settings-art" src="/ingredient-stickers/calamansi.webp"
          width={100} height={100} alt="" draggable={false} unoptimized />
        <form method="dialog" className="kitchen-settings-close">
          <button type="submit" aria-label="Close Kitchen Settings"><X size={18} aria-hidden="true" /></button>
        </form>
      </header>

      <div className="kitchen-settings-body">
        <fieldset className="kitchen-household" disabled={!pantryReady}>
          <legend>How many people are you cooking for?</legend>
          <div className="kitchen-portions">
            {SERVING_BANDS.map(({ key, people }) => (
              <label key={key}>
                <input className="sr-only" type="radio" name="kitchen-household-size"
                  value={key} checked={band.key === key}
                  onChange={() => void update(h => ({ ...h, band: key }))} />
                <span>{people}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button type="button" className="kitchen-setting-row" aria-haspopup="dialog"
          onClick={event => openPicker(event, "region")}>
          <MapPin size={18} aria-hidden="true" /><span>Market region</span>
          <small title={home.marketName}>{home.marketName}</small><ChevronDown size={14} aria-hidden="true" />
        </button>
        <button className="kitchen-price-launch" type="button" aria-haspopup="dialog" aria-controls="pantry-price-book"
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            onRecordPrices(event.currentTarget);
          }}>
          <BookOpen size={19} aria-hidden="true" /><span>Record your own prices</span><ChevronRight size={16} aria-hidden="true" />
        </button>
        <button type="button" className="kitchen-setting-row" aria-haspopup="dialog"
          onClick={event => openPicker(event, "avoid")}>
          <Leaf size={18} aria-hidden="true" /><span>Ingredients to avoid</span>
          <small>{avoidCount ? avoidCount + " selected" : "None"}</small><ChevronDown size={14} aria-hidden="true" />
        </button>
        <label className="kitchen-setting-row kitchen-cart-motion">
          <ShoppingCart size={18} aria-hidden="true" /><span>Animate ingredients into cart</span>
          <input type="checkbox" checked={animateCart} onChange={event => setCartMotion(event.currentTarget.checked)} />
        </label>
      </div>

      <footer className="kitchen-settings-footer">
        {storageError && <p role="status">Available for this visit only.</p>}
        <form method="dialog">
          <button type="submit"><Check size={16} aria-hidden="true" /> Done</button>
        </form>
      </footer>
    </dialog>
    {picker && <KitchenPicker kind={picker} count={avoidCount} onDismiss={() => setPicker(null)} />}
  </>);
}
