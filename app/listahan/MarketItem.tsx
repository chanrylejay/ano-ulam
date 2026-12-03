import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ChevronDown, ShoppingCart } from "lucide-react";
import { PurchaseDetail } from "@/components/DishReceipt";
import { useKitchen } from "@/components/Kitchen";
import { englishUnit, pesos, roundQty, showQty, type BasketRow } from "@/lib/basket";
import { buyRow, markInBag, type Trip } from "@/lib/household";
import { stickerPath } from "@/lib/pantry-stickers";
import type { ShoppingItem } from "@/lib/shopping-list";

type Quote = ShoppingItem["next"];

export function IngredientCartIcon({ added }: { added: boolean }) {
  const Icon = added ? Check : ShoppingCart;
  return <Icon className="market-item-cart-icon" size={16} strokeWidth={added ? 2.3 : 1.6} aria-hidden="true" />;
}

function PaymentForm({ tripKey, row, bought, next, onSaved }: {
  tripKey: string; row: BasketRow; bought: number; next: Quote; onSaved: () => void;
}) {
  const { home, update, today } = useKitchen();
  const [qty, setQty] = useState(next ? String(next.buy) : "");
  const [price, setPrice] = useState<string | null>(null);
  const [saveQuote, setSaveQuote] = useState(false);
  const [saving, setSaving] = useState(false);
  const priceValue = price ?? (next && Number(qty) === next.buy ? String(next.cents / 100) : "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !qty || !priceValue) return;
    setSaving(true);
    try {
      const cents = Math.round(Number(priceValue) * 100);
      await update((home) => buyRow(home, tripKey, row.name, cents, Number(qty), bought, today, saveQuote));
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="market-payment" onSubmit={submit}>
      <label>
        Quantity bought
        <span className="editor-number">
          <input aria-label={row.name + " quantity bought"} type="number" inputMode="decimal"
            required min="0.001" max="1000000" step="0.001" value={qty} onChange={(e) => setQty(e.target.value)} />
          <span className="editor-unit">{englishUnit(row.unit, Number(qty))}</span>
        </span>
      </label>
      <label>
        Amount paid
        <span className="editor-number market-money-field">
          <span className="editor-unit" aria-hidden="true">₱</span>
          <input aria-label={row.name + " amount paid in pesos"} type="number" inputMode="decimal"
            required min="0" max="1000000" step="0.01" value={priceValue} onChange={(e) => setPrice(e.target.value)} />
        </span>
      </label>
      <button className="editor-action" disabled={saving} type="submit"><Check size={15} /> Save payment</button>
      <label className="market-reuse">
        <input type="checkbox" checked={saveQuote} onChange={(e) => setSaveQuote(e.target.checked)} />
        Remember this price for {home.marketName}
      </label>
    </form>
  );
}

export function MarketItem({ item, trip, tripKey, onAdd, anchorSuffix = "" }: {
  item: ShoppingItem; trip: Trip; tripKey: string; onAdd: (source: HTMLImageElement | null, signal: AbortSignal) => void;
  anchorSuffix?: string;
}) {
  const { update } = useKitchen();
  const { row, bought, left, next } = item;
  const details = useRef<HTMLDetailsElement>(null);
  const sticker = useRef<HTMLImageElement>(null);
  const flight = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<boolean | null>(null);
  const inBag = pending ?? !!trip.inBag?.includes(row.name);
  const paid = bought >= row.shortage;
  useEffect(() => {
    if (!inBag || !left) flight.current?.abort();
  }, [inBag, left]);
  useEffect(() => () => flight.current?.abort(), []);
  const saved = trip.savedQuotes?.[row.name];
  const surplus = roundQty(bought + (next?.buy || 0) - row.shortage);
  const quantity = showQty(left ? next?.buy ?? left : bought || row.shortage, row.unit, "en");
  const price = left > 0
    ? next ? pesos(next.cents) : "Price needed"
    : bought > 0 ? pesos(trip.paid[row.name]) : "";
  let description = quantity;
  if (paid) description = "Paid · " + quantity;
  else if (!left) description = bought > 0 ? "Partly paid · rest from pantry" : "From pantry";
  else if (bought > 0) description = quantity + " to buy";

  function closeAfterSave() {
    if (!details.current) return;
    details.current.open = false;
    details.current.querySelector("summary")?.focus({ preventScroll: true });
  }

  return (
    <li className="market-item" data-in-cart={inBag && left > 0 || undefined}>
      <details ref={details} id={"market-ingredient-" + encodeURIComponent(row.name) + anchorSuffix} className="market-item-details">
        <summary title={left ? "View price and record payment" : "View purchase details"}>
          <Image ref={sticker} src={stickerPath(row.name)} width={40} height={40} className="market-sticker" alt="" loading="eager" unoptimized />
          <span className="market-item-text">
            <strong>{row.name}</strong>
            <small>{description}</small>
          </span>
          <span className="market-item-price">
            {price}
          </span>
          <ChevronDown size={16} className="market-chevron" aria-hidden="true" />
        </summary>
        <div className="market-item-body">
          {bought > 0 && <p className="market-purchase-note"><Check size={15} /> Paid {pesos(trip.paid[row.name])} for {showQty(bought, row.unit, "en")}</p>}
          {left > 0 && (
            <PaymentForm key={JSON.stringify([bought, next?.buy, next?.cents])} tripKey={tripKey} row={row}
              bought={bought} next={next} onSaved={closeAfterSave} />
          )}
          {surplus > 0 && <p className="market-quantity-note">
            {left > 0 && <>The recipe still needs {showQty(left, row.unit, "en")}. </>}
            {showQty(surplus, row.unit, "en")} left over{left > 0 ? " with this purchase" : ""}.
          </p>}
          {saved && <p className="market-quantity-note">Saved at {saved.market} · {pesos(Math.round(saved.price * 100))} / {showQty(saved.size, row.unit, "en")}</p>}
          {!!row.purchases.length && <details className="market-source">
            <summary>Original price details <ChevronDown size={13} aria-hidden="true" /></summary>
            <PurchaseDetail row={row} language="en" />
          </details>}
          {!bought && !row.purchases.length && !left && <p className="market-quantity-note">Covered by your pantry.</p>}
        </div>
      </details>
      {left > 0 ? (
        <button type="button" className="market-add" aria-pressed={inBag}
          title={inBag ? "Remove from cart" : "Add to cart"}
          aria-label={inBag ? "Remove " + row.name + " from cart" : "Add " + row.name + " to cart"}
          onClick={async () => {
            const value = !inBag;
            setPending(value);
            flight.current?.abort();
            if (value) {
              flight.current = new AbortController();
              onAdd(sticker.current, flight.current.signal);
            }
            try {
              await update((h) => markInBag(h, tripKey, row.name, value));
            } finally {
              setPending((latest) => latest === value ? null : latest);
            }
          }}>
          <IngredientCartIcon added={inBag} />
        </button>
      ) : (
        <span className="market-settled"><Check size={15} aria-hidden="true" /> {paid ? "Paid" : "Ready"}</span>
      )}
    </li>
  );
}
