"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus, Refrigerator, X } from "lucide-react";
import { englishUnit, showQty, usableStock, type Need } from "@/lib/basket";
import { setRecipeStock } from "@/lib/household";
import { stickerPath } from "@/lib/pantry-stickers";
import { useKitchen } from "./Kitchen";

type Edit = { rows: Need[]; ingredient: string; anchor: HTMLElement; markAllEnough?: boolean };
const EditContext = createContext<((edit: Edit) => void) | null>(null);
const fridgeUrl = "/pantry#pantry-fridge";
const saveError = "Your fridge couldn’t be saved. Please try again.";

export function usePantryEditor() {
  const open = useContext(EditContext);
  if (!open) throw Error("Pantry editor is required");
  return open;
}

function Editor({ edit, close }: { edit: Edit & { saveFailed?: boolean }; close: () => void }) {
  const { home, today, update } = useKitchen();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const navigating = useRef(false);
  const [name, setName] = useState(edit.ingredient);
  const row = edit.rows.find((item) => item.name === name)!;
  const stock = home.stock[name];
  const usable = usableStock(stock, today);
  const stored = usable && usable.qty > 0 ? String(usable.qty) : "";
  const baseline = stock ? stored : String(row.qty);
  const [draft, setDraft] = useState<string | null>(() => edit.saveFailed ? String(Math.max(row.qty, Number(stored))) : null);
  const [error, setError] = useState(edit.saveFailed ? saveError : "");
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState<number | null>(edit.markAllEnough && !edit.saveFailed ? Number(stored) : null);
  const amount = draft ?? baseline;
  const qty = Number(amount);
  const sameAmount = amount === "" || baseline === "" ? amount === baseline : qty === Number(baseline);
  const changed = draft !== null && (!sameAmount || (amount !== "" && !!usable?.enough));
  const done = (!!stock && !changed) || (!stock && amount !== "" && qty === 0);
  const removing = !!stock && amount !== "" && qty === 0;
  const needed = showQty(row.qty, row.unit, "en");
  const validAmount = amount !== "" && Number.isFinite(qty) && qty >= 0 && qty <= 1000000;
  const action = done ? "Done" : removing ? "Remove from fridge" : stock ? "Save changes" : "Add to fridge";

  function changeAmount(value: string) {
    setDraft(value);
    setError("");
    setJustSaved(null);
  }

  function openFridge() {
    navigating.current = true;
    ref.current?.close();
    router.push(fridgeUrl);
  }

  async function save(intent: "amount" | "open-fridge" | "enough") {
    if (busy.current) return;
    const goToFridge = intent === "open-fridge";
    const markEnough = intent === "enough";
    if (done && !markEnough) {
      if (goToFridge) openFridge();
      else ref.current?.close();
      return;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      const requestedQty = markEnough ? row.qty : qty;
      let savedQty = requestedQty;
      const saved = await update((h) => {
        const next = setRecipeStock(h, name, requestedQty, today, markEnough);
        savedQty = usableStock(next.stock[name], today)?.qty ?? 0;
        return next;
      }, true);
      if (!saved) {
        setError(saveError);
        return;
      }
      if (goToFridge) openFridge();
      else if (savedQty === 0) ref.current?.close();
      else {
        setJustSaved(savedQty);
        setDraft(null);
      }
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus({ preventScroll: true });
    }
  }, []);

  let hint = "";
  if (!changed && stock && !usable) hint = "Enter the amount that’s still usable.";
  else if (!changed && usable?.enough) {
    hint = stored ? "Also marked as enough for your household." : "In your fridge. Exact amount unknown.";
  } else if (removing) hint = "Saving zero removes this sticker from your fridge.";
  else if (!stock && draft === null) hint = "Adjust to match what you have at home.";
  else if (validAmount) hint = qty >= row.qty ? "Enough for this recipe." : `${showQty(row.qty - qty, row.unit, "en")} still needed for this recipe.`;

  return (
    <dialog ref={ref} lang="en" className="pantry-dialog editor-surface" aria-labelledby="quick-pantry-title"
      onCancel={(e) => { if (busy.current) e.preventDefault(); }}
      onClose={() => {
        close();
        if (navigating.current) return;
        const target = edit.anchor.isConnected && edit.anchor.getClientRects().length && !edit.anchor.matches(":disabled")
          ? edit.anchor
          : document.querySelector<HTMLElement>(".notebook-heading h3") || document.getElementById("main-content");
        target?.focus({ preventScroll: true });
      }}>
      <header className="fridge-quantity-header">
        <Image src={stickerPath(name)} width={72} height={72} unoptimized alt="" />
        <div>
          <h2 id="quick-pantry-title"><span className="sr-only">Fridge quantity for </span>{name}</h2>
          <p>This recipe needs <strong>{needed}</strong>.</p>
        </div>
        <button type="button" className="fridge-quantity-close" aria-label="Close fridge editor" disabled={saving}
          onClick={() => ref.current?.close()}><X size={19} aria-hidden="true" /></button>
      </header>
      <form className="fridge-quantity-form" onSubmit={(e) => { e.preventDefault(); void save("amount"); }}>
        <div className="fridge-quantity-body editor-scroll">
          {edit.rows.length > 1 && <>
            <label htmlFor="quick-ingredient">Ingredient</label>
            <select id="quick-ingredient" value={name} disabled={saving}
              onChange={(e) => { setName(e.target.value); setDraft(null); setJustSaved(null); setError(""); }}>
              {edit.rows.map((item) => <option key={item.name}>{item.name}</option>)}
            </select>
          </>}
          <div className="fridge-quantity-line">
            <label htmlFor="quick-quantity">{stock ? "Amount in your fridge" : "Amount to add"}</label>
            <div className="editor-number">
              <input ref={inputRef} id="quick-quantity" type="number" inputMode="decimal" min="0" max="1000000" step="0.001"
                required disabled={saving} value={amount} placeholder="Qty"
                aria-describedby="quick-unit quick-hint" onChange={(e) => changeAmount(e.target.value)} />
              <span id="quick-unit" className="editor-unit">{englishUnit(row.unit, qty)}</span>
            </div>
          </div>
          <p id="quick-hint" className="fridge-quantity-hint" aria-live="polite" data-error={error ? true : undefined}>
            {error || (stock && justSaved !== null && stored === String(justSaved) && !changed ? "Saved to your fridge. " : "")}
            {!error && hint}
          </p>
          <button type="button" className="fridge-quantity-enough" aria-disabled={saving}
            onClick={() => void save("enough")}>
            <Check size={16} aria-hidden="true" /> I have enough for this dish
          </button>
        </div>
        <footer className="editor-footer fridge-quantity-footer">
          {changed ? (
            <button type="button" className="fridge-quantity-link" disabled={saving} onClick={(e) => {
              if (e.currentTarget.form?.reportValidity()) void save("open-fridge");
            }}><Refrigerator size={17} aria-hidden="true" /> Save &amp; open fridge</button>
          ) : (
            <Link href={fridgeUrl} className="fridge-quantity-link" onClick={(e) => {
              if (busy.current) e.preventDefault();
              else if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                navigating.current = true;
                ref.current?.close();
              }
            }}><Refrigerator size={17} aria-hidden="true" /> Open fridge</Link>
          )}
          <button type="submit" className="editor-action fridge-quantity-primary" data-remove={removing || undefined}
            formNoValidate={done} disabled={saving}>
            {done ? <Check aria-hidden="true" /> : !stock ? <Plus aria-hidden="true" /> : null}
            {saving ? "Saving…" : action}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export function PantryEditProvider({ children }: { children: ReactNode }) {
  const { today, update } = useKitchen();
  const [edit, setEdit] = useState<(Edit & { saveFailed?: boolean }) | null>(null);
  async function open(request: Edit) {
    if (!request.markAllEnough) {
      setEdit(request);
      return;
    }
    const saved = await update((h) => request.rows.reduce(
      (next, row) => setRecipeStock(next, row.name, row.qty, today, true), h), true);
    setEdit({ ...request, saveFailed: !saved });
  }
  return (
    <EditContext.Provider value={open}>
      {children}
      {edit && <Editor edit={edit} close={() => setEdit(null)} />}
    </EditContext.Provider>
  );
}
