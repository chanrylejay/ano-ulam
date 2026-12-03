"use client";

import { useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Pencil, ShoppingBasket, Tag } from "lucide-react";
import { usePantryEditor } from "./PantryQuickEdit";
import { useKitchen } from "./Kitchen";
import { IngredientPurchaseFacts } from "./DishReceipt";
import { SukiPriceForm } from "./SukiPriceForm";
import { cookingAmount, englishUnit, offersFor, pesos, showQty, usableStock, type BasketRow, type Offer } from "@/lib/basket";
import type { Recipe } from "@/lib/recipes";
import { isShopSukiOffer } from "@/lib/shopsuki";

export type CheckIngredient = (row: BasketRow, checked: boolean) => void;

function rateUnit(offer: Offer, unit: string) {
  if (offer.perKg) return "kg";
  if (isShopSukiOffer(offer)) return "pack";
  return offer.size === 1 ? englishUnit(unit, 1) : showQty(offer.size, unit, "en");
}

type Props = {
  row: BasketRow;
  recipe: Recipe;
  multiplier: number;
  delta: number;
  notebook: boolean;
  onCheck?: CheckIngredient;
  onRemove?: () => void;
};

function notebookPhrase(measure: string, name: string) {
  const ingredient = <b>{name}</b>;
  if (/\b(?:piraso|kutsara|kutsarita|tasa|tali|lata|bote)$/.test(measure)) return <>{measure}ng {ingredient}</>;
  if (/\b(?:ulo|butil|takal|tangkay|hiwa|dahon|g|kg|ml|liter)$/.test(measure)) return <>{measure} ng {ingredient}</>;
  return <>{ingredient} · {measure}</>;
}

export function RecipeIngredientRow({ row, recipe, multiplier, delta, notebook, onCheck, onRemove }: Props) {
  const edit = usePantryEditor();
  const { home, market, today } = useKitchen();
  const [expanded, setExpanded] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const priceEditor = useRef<HTMLDetailsElement>(null);
  const [editingPrice, setEditingPrice] = useState(false);
  const [saved, setSaved] = useState(false);
  const infoId = useId();
  const owned = row.shortage === 0;
  const partial = !owned && row.owned > 0;
  const measure = cookingAmount(recipe, row, multiplier);
  const price = row.cents === null ? "Price unavailable" : pesos(row.cents);
  const offers = offersFor(row, home, market?.prices || {}, market?.date || "");
  const purchase = row.purchases.length === 1 ? row.purchases[0].offer : undefined;
  const personal = home.offers[row.name] || [];
  const savedOffer = row.purchases.find(({ offer }) => personal.includes(offer))?.offer
    ?? offers.find(offer => personal.includes(offer));
  const hasBreakdown = row.purchases.length > 0 || delta !== 0;
  const pantryNote = row.owned > 0 ? showQty(row.owned, row.unit, "en") + " from your fridge" : "";
  const packNote = row.buy > row.shortage ? showQty(row.shortage, row.unit, "en") + (partial ? " still needed" : " needed for this recipe") : "";

  function finishPrice() {
    setSaved(true);
    const editor = priceEditor.current;
    if (editor) editor.open = false;
    requestAnimationFrame(() => {
      if (editor?.isConnected && editor.getClientRects().length) {
        editor.querySelector("summary")?.focus({ preventScroll: true });
      } else if (document.activeElement === document.body) {
        document.getElementById("main-content")?.focus({ preventScroll: true });
      }
    });
  }

  const info = (
    <div className="ingredient-info" lang="en">
      <div className="ingredient-reading">
        <div className="ingredient-overview">
          <div className="ingredient-plan">
            {owned ? <Check aria-hidden="true" /> : <ShoppingBasket aria-hidden="true" />}
            <div>
              <p className="ingredient-quantity">{owned ? "Nothing to buy" :
                (row.buy ? "Buy " : "Need ") + showQty(row.buy || row.shortage, row.unit, "en")}</p>
              {purchase && <p className="ingredient-rate">
                {pesos(Math.round((purchase.perKg || purchase.price) * 100))} <span>per {rateUnit(purchase, row.unit)}</span>
              </p>}
              {row.cents === null && <p>Add a price to see the estimate.</p>}
              {(pantryNote || packNote) && <p>{[pantryNote, packNote].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
          {hasBreakdown && (
            <button type="button" className="ingredient-action ingredient-breakdown" aria-expanded={showBreakdown}
              aria-controls={infoId + "-basis"} onClick={() => setShowBreakdown(!showBreakdown)}>
              Price breakdown <ChevronDown size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div id={infoId + "-basis"} className="ingredient-buying" hidden={!showBreakdown || !hasBreakdown}>
          <IngredientPurchaseFacts row={row} today={today} />
          {(delta !== 0 || row.buy > row.shortage) && <dl className="ingredient-facts">
            {delta !== 0 && <div><dt>Since last estimate</dt><dd>
              {pesos(Math.abs(delta))} {delta < 0 ? "lower" : "higher"}
            </dd></div>}
            {row.buy > row.shortage && <div><dt>Left after cooking</dt><dd>{showQty(row.buy - row.shortage, row.unit, "en")}</dd></div>}
          </dl>}
        </div>
      </div>
      <button type="button" className="ingredient-action ingredient-pantry-edit" aria-haspopup="dialog"
        aria-label={`Edit fridge quantity for ${row.name}`}
        onClick={e => edit({ rows: [row], ingredient: row.name, anchor: e.currentTarget })}>
        <Pencil size={16} aria-hidden="true" /> Edit fridge
      </button>
      <details className="quote-edit" ref={priceEditor} onToggle={e => {
        setEditingPrice(e.currentTarget.open);
        if (e.currentTarget.open) setSaved(false);
      }}>
        <summary>
          <span className="price-edit-label"><Tag size={16} aria-hidden="true" />{savedOffer ? "Edit my price" : "Set my price"}</span>
          <span className="price-edit-cancel">Cancel</span>
        </summary>
        {editingPrice && <SukiPriceForm key={JSON.stringify([home.region, home.marketName])}
          row={row} savedOffer={savedOffer} onSaved={finishPrice} />}
      </details>
      {!notebook && !onCheck && (!owned || onRemove) && <div className="ingredient-shortcuts">
        {!owned && <button type="button" className="ingredient-action"
          onClick={e => edit({ rows: [row], ingredient: row.name, anchor: e.currentTarget, markAllEnough: true })}>
          I have enough
        </button>}
        {onRemove && <button type="button" className="ingredient-action" onClick={onRemove}>Remove optional ingredient</button>}
      </div>}
      <p className="ingredient-saved" role="status">{saved && <><Check size={14} aria-hidden="true" /> Market price saved.</>}</p>
    </div>
  );

  if (notebook || onCheck) {
    const Quantity = onCheck ? "label" : "div";
    const name = home.customIngredients[row.name] ? row.name : row.name.toLocaleLowerCase("fil");
    const purchase = row.buy > 0 ? showQty(row.buy, row.unit) : "Kulang · " + showQty(row.shortage, row.unit);
    return (
      <li className="notebook-item" data-ingredient={row.name} data-stocked={owned || undefined}>
        <div className="notebook-line">
          <Quantity className={onCheck ? "notebook-check" : "notebook-amount"}>
            {onCheck && <input
              type="checkbox"
              aria-label={`May sapat na ${row.name} sa bahay, ${measure} para sa luto`}
              aria-describedby={infoId + "-stock"}
              checked={owned}
              ref={(input) => { if (input) input.indeterminate = partial; }}
              onChange={(e) => {
                const input = e.currentTarget;
                if (!input.checked && !usableStock(home.stock[row.name], today)?.checklistQty) {
                  edit({ rows: [row], ingredient: row.name, anchor: input });
                } else {
                  onCheck(row, input.checked);
                }
              }}
            />}
            <span>
              <span className="notebook-phrase">{notebookPhrase(measure, name)}</span>
              <small id={infoId + "-stock"} className={expanded ? "sr-only" : undefined}>
                {!owned && row.buy > 0 && <span className="sr-only">Kailangang bilhin </span>}
                {owned ? "Mula sa ref" : purchase}
                {partial && <> · May {showQty(row.owned, row.unit)} sa ref</>}
              </small>
            </span>
          </Quantity>
          <button
            type="button" className="notebook-price"
            lang="en" aria-label={`Price details for ${row.name}, ${price}`}
            aria-expanded={expanded} aria-controls={infoId}
            onClick={() => setExpanded(!expanded)}
          >
            {price} <ChevronDown size={14} aria-hidden="true" />
          </button>
        </div>
        <div id={infoId} hidden={!expanded}>{info}</div>
      </li>
    );
  }

  return (
    <li>
      <details className="ingredient-detail" data-ingredient={row.name}>
        <summary>
          <ChevronRight className="row-chevron" size={15} aria-hidden="true" />
          <span className="ingredient-name">
            <b>{row.name}</b>
            {onRemove && <span className="optional-tag">optional</span>}
            <small>Recipe needs {measure}{row.buy > 0 &&
              <span className="ingredient-buy-preview"> · Buy {showQty(row.buy, row.unit)}</span>}</small>
          </span>
          <strong className={owned ? "already-owned" : undefined}>{owned ? "✓ In fridge" : price}</strong>
        </summary>
        {info}
      </details>
    </li>
  );
}
