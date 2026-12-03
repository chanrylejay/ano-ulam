"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useKitchen } from "./Kitchen";
import { saveOffer } from "@/lib/household";
import { englishUnit, showQty, type BasketRow, type Offer } from "@/lib/basket";

type Props = { row: BasketRow; savedOffer?: Offer; onSaved: () => void };

export function SukiPriceForm({ row, savedOffer, onSaved }: Props) {
  const { home, today, update } = useKitchen();
  const id = useId();
  const pack = row.purchases[0]?.offer;
  const defaultSize = pack && !pack.perKg ? pack.size : row.buy || row.shortage || row.qty;
  const [lot, setLot] = useState(String(savedOffer?.size ?? Math.max(.01, defaultSize)));
  const [price, setPrice] = useState(savedOffer ? String(savedOffer.price) : "");
  const [place, setPlace] = useState(savedOffer?.source === "Suki ko" ? "" : savedOffer?.source ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const size = Number(lot);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");
    let applied = false;
    try {
      const stored = await update(h => {
        if (h.region !== home.region || h.marketName !== home.marketName) return h;
        const next = saveOffer(h, row.name, size, Number(price), place.trim() || "Suki ko", today);
        applied = next !== h;
        return next;
      }, true);
      if (!stored) setMessage("Couldn’t save in this browser. Keep this open and try again.");
      else if (!applied) setMessage("Couldn’t apply this price. Reopen the editor and try again.");
      else onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="ingredient-price-form editor-surface" aria-labelledby={id + "-title"} onSubmit={save}>
      <h5 id={id + "-title"}>Your price for {row.name}</h5>
      <div className="ingredient-price-fields">
        <div>
          <label className="price-field-name" htmlFor={id + "-size"}>Quantity</label>
          <label className="editor-number" htmlFor={id + "-size"}>
            <input id={id + "-size"} name="lot-size" type="number" inputMode="decimal" required
              min=".01" max="1000000" step=".001" value={lot} onChange={e => setLot(e.target.value)} />
            <span className="editor-unit">{englishUnit(row.unit, size)}</span>
          </label>
        </div>
        <div>
          <label className="price-field-name" htmlFor={id + "-price"}>
            {size > 0 && Number.isFinite(size) ? "Price for " + showQty(size, row.unit, "en") : "Total price"}
            <span className="sr-only"> in pesos</span>
          </label>
          <span className="editor-number ingredient-pesos">
            <span aria-hidden="true">₱</span>
            <input id={id + "-price"} name="lot-price" type="number" inputMode="decimal" autoFocus required
              min=".01" max="1000000" step=".01" enterKeyHint="done" value={price} onChange={e => setPrice(e.target.value)} />
          </span>
        </div>
      </div>
      <div className="ingredient-price-footer">
        <details className="ingredient-store">
          <summary>{place.trim() || "Add store"} <ChevronDown size={13} aria-hidden="true" /></summary>
          <label className="sr-only" htmlFor={id + "-store"}>Store or stall name (optional)</label>
          <input id={id + "-store"} name="stall-name" type="text" maxLength={60} value={place}
            onChange={e => setPlace(e.target.value)} />
        </details>
        <button type="submit" className="editor-action" disabled={saving}>
          <Check size={14} aria-hidden="true" />{saving ? "Saving…" : "Save price"}
        </button>
      </div>
      <p className="ingredient-price-error" role="status">{message}</p>
    </form>
  );
}
