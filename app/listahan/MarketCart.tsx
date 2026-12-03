"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, ShoppingCart, Trash2, Undo2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type MouseEvent, type RefObject } from "react";
import { useKitchen } from "@/components/Kitchen";
import { markInBag } from "@/lib/household";
import { cartEstimate, marketReceipt, type MarketReceipt } from "@/lib/market-receipt";
import { pesos } from "@/lib/basket";
import { stickerPath } from "@/lib/pantry-stickers";
import { setGroceryInCart, type CartGroup } from "@/lib/shopping-list";
import { MarketCheckout } from "./MarketCheckout";
import "./market-cart.css";

type CartEntry = { key: string; name: string; groceryDay?: string };
const entryId = (key: string, name: string) => key + "/" + name;

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function MarketCart({ dialogRef, groups, checkoutDay, onOpenList }: {
  dialogRef: RefObject<HTMLDialogElement>;
  groups: CartGroup[];
  checkoutDay?: string;
  onOpenList?: () => void;
}) {
  const { update } = useKitchen();
  const titleId = useId();
  const backdropPress = useRef(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const proceedButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const restoreCheckoutFocus = useRef(false);
  const [receipt, setReceipt] = useState<MarketReceipt | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [lastRemoved, setLastRemoved] = useState<CartEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const items = groups.flatMap((group) => group.items.map((item) => ({ ...item, key: group.key, groceryDay: group.groceryDay })));
  const selectedItems = items.filter(({ key, name }) => selected.has(entryId(key, name)));
  const estimate = cartEstimate(groups);
  const count = estimate.count;

  useEffect(() => {
    if (receipt) heading.current?.focus({ preventScroll: true });
    else if (restoreCheckoutFocus.current) {
      (proceedButton.current?.disabled ? closeButton.current : proceedButton.current)?.focus({ preventScroll: true });
      restoreCheckoutFocus.current = false;
    }
  }, [receipt]);

  useEffect(() => {
    // showModal() reads the native autofocus attribute each time the drawer opens.
    if (closeButton.current) closeButton.current.autofocus = true;
  }, []);

  useEffect(() => {
    if (lastRemoved.length && dialogRef.current?.open) undoButton.current?.focus({ preventScroll: true });
  }, [lastRemoved, dialogRef]);

  function select(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function changeBag(entries: CartEntry[], inBag: boolean) {
    if (busy || !entries.length) return;
    setBusy(true);
    try {
      let changed: CartEntry[] = [];
      await update((latest) => {
        changed = [];
        let next = latest;
        for (const entry of entries) {
          const { key, name, groceryDay } = entry;
          const names = groceryDay ? next.groceryCart[groceryDay] : next.trips[key]?.inBag;
          if (Boolean(names?.includes(name)) === inBag) continue;
          const updated = groceryDay ? setGroceryInCart(next, groceryDay, name, inBag) : markInBag(next, key, name, inBag);
          if (updated !== next) changed.push(entry);
          next = updated;
        }
        return next;
      });
      if (dialogRef.current?.open) {
        if (inBag) closeButton.current?.focus({ preventScroll: true });
        setSelected(new Set());
        setLastRemoved(inBag ? [] : changed);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      id="market-cart"
      ref={dialogRef}
      className="market-cart"
      lang="en"
      aria-labelledby={titleId}
      {...{ closedby: "any" }}
      onClose={() => {
        restoreCheckoutFocus.current = false;
        setReceipt(null);
        setSelected(new Set());
        setLastRemoved([]);
      }}
      onPointerDown={(event) => {
        if (!("closedBy" in HTMLDialogElement.prototype)) {
          backdropPress.current = event.button === 0 && isBackdrop(event);
        }
      }}
      onClick={(event) => {
        if (backdropPress.current && isBackdrop(event)) event.currentTarget.close();
        backdropPress.current = false;
      }}
    >
      <header className="market-cart-head">
        {receipt ? (
          <button type="button" className="market-cart-close" aria-label="Back to cart"
            onClick={() => { restoreCheckoutFocus.current = true; setReceipt(null); }}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        ) : <span className="market-cart-mark" aria-hidden="true"><ShoppingCart size={20} /></span>}
        <h2 id={titleId} ref={heading} tabIndex={-1}>{receipt ? "Checkout" : "Shopping cart"}</h2>
        {count > 0 && !receipt && (
          <button className="market-cart-clear" type="button" disabled={busy} onClick={() => void changeBag(items, false)}>
            Clear cart
          </button>
        )}
        <form method="dialog">
          <button ref={closeButton} className="market-cart-close" type="submit" aria-label={receipt ? "Close checkout" : "Close shopping cart"}>
            <X size={21} aria-hidden="true" />
          </button>
        </form>
      </header>

      {receipt ? <MarketCheckout receipt={receipt} /> : <>
      {lastRemoved.length > 0 && (
        <div className="market-cart-feedback">
          <span role="status">{lastRemoved.length} {lastRemoved.length === 1 ? "item" : "items"} removed</span>
          <button ref={undoButton} type="button" disabled={busy} onClick={() => void changeBag(lastRemoved, true)}>
            <Undo2 size={15} aria-hidden="true" /> Undo
          </button>
        </div>
      )}
      <div className="market-cart-body" data-empty={!count || undefined}>
        {count === 0 ? (
          <div className="market-cart-empty">
            <div className="market-cart-empty-art" aria-hidden="true">
              {["Pechay", "Kamatis"].map((name) => (
                <Image key={name} src={stickerPath(name)} width={56} height={56} alt="" unoptimized />
              ))}
            </div>
            <h3>Your cart is empty</h3>
            {onOpenList
              ? <p>Choose <strong>Add to cart</strong> on a recipe to get its ingredients.</p>
              : <p>Add an ingredient or choose a dish to start your list.</p>}
          </div>
        ) : groups.filter((group) => group.items.length).map((group) => (
          <section key={group.key} className="market-cart-group">
            <h3>{group.name}</h3>
            <ul role="list">
              {group.items.map((item) => (
                <li key={item.name} className="market-cart-row">
                  <label className="market-cart-check">
                    <input type="checkbox" disabled={busy} checked={selected.has(entryId(group.key, item.name))}
                      onChange={(event) => select(entryId(group.key, item.name), event.currentTarget.checked)} />
                    <span className="sr-only">Select {item.name} for {group.name}</span>
                  </label>
                  <Image src={stickerPath(item.name)} width={28} height={28} alt="" unoptimized />
                  <span className="market-cart-item">
                    <strong>{item.name}</strong>{" "}
                    <small>{item.quantity}</small>
                  </span>
                  <span className="market-cart-price" data-unpriced={item.cents === null || undefined}>
                    {item.cents === null ? "Price needed" : pesos(item.cents)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="market-cart-footer" data-checkout={checkoutDay ? true : undefined}>
        {count > 0 && (
          <div className="market-cart-total" aria-live="polite" aria-atomic="true">
            <span>{estimate.label}</span>
            <strong>{estimate.total}</strong>
            {estimate.note && <small>{estimate.note}</small>}
          </div>
        )}
        {count === 0 && onOpenList && (
          <Link href="/listahan" className="market-cart-list-link secondary">
            Open shopping list <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
        {selectedItems.length > 0 ? (
          <button type="button" className="market-cart-remove-selected" disabled={busy}
            onClick={() => void changeBag(selectedItems, false)}>
            <span><Trash2 size={14} aria-hidden="true" /> Remove selected ({selectedItems.length})</span>
          </button>
        ) : (
          <form method="dialog">
            <button type="submit" className={checkoutDay ? "market-continue-quiet" : "market-cart-continue primary"} onClick={count && onOpenList ? onOpenList : undefined}>
              {count && onOpenList ? <>Open shopping list <ChevronRight size={16} aria-hidden="true" /></> : "Continue shopping"}
            </button>
          </form>
        )}
        {checkoutDay && (
          <button type="button" ref={proceedButton} className="market-proceed primary" disabled={!count || busy}
            onClick={() => setReceipt(marketReceipt(groups, checkoutDay))}>
            Proceed with checkout <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
      </footer>
      </>}
    </dialog>
  );
}
