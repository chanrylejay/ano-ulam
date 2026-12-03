"use client";

import Link from "next/link";
import Image from "next/image";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Pencil, Plus, Trash2, UsersRound, X } from "lucide-react";
import { englishUnit, ingredientUnits, needsFor, pesos, recipePortion, type Need } from "@/lib/basket";
import { savePersonalRecipe, type RecipeEditLine } from "@/lib/household";
import { stickerPath } from "@/lib/pantry-stickers";
import type { Recipe } from "@/lib/recipes";
import { useKitchen } from "./Kitchen";
import RecipeCauldron, { type IngredientDrop } from "./RecipeCauldron";
import { RecipeIngredientPicker } from "./RecipeIngredientPicker";
import "./recipe-editor.css";

type Request = { recipe: Recipe; anchor: HTMLButtonElement };
const EditorContext = createContext<((request: Request) => void) | null>(null);
const focusTextField = (clickDetail: number) => clickDetail === 0 || !window.matchMedia("(pointer: coarse)").matches;
type DraftRow = {
  key: number;
  name: string;
  amount: string;
  unit: string;
  added?: boolean;
  lotSize?: string;
  price?: string;
};
const draftRows = (items: Need[]): DraftRow[] => items.map(({ name, qty, unit }, key) => ({
  key, name, amount: String(qty), unit,
}));

export function EditRecipeButton({ recipe, personal }: { recipe: Recipe; personal: boolean }) {
  const open = useContext(EditorContext)!;
  return (
    <button
      type="button"
      className="edit-recipe-link"
      data-recipe-opener
      onClick={(e) => open({ recipe, anchor: e.currentTarget })}
    >
      <Pencil size={14} aria-hidden="true" />
      <span>
        {!personal && "May sarili kang recipe? "}
        <span className="recipe-edit-action">{personal ? "I-edit ang recipe mo" : "Patingin"}</span>
      </span>
    </button>
  );
}

function Editor({ request: { recipe, anchor }, close }: { request: Request; close: () => void }) {
  const { home, update, today, ingredientCatalog, baskets } = useKitchen();
  const dialog = useRef<HTMLDialogElement>(null);
  const [original] = useState(() => needsFor(recipe, 1, home.extras[recipe.id], home.mixAnnatto, home.swaps[recipe.id]));
  const [initialVersion] = useState(() => JSON.stringify(home.personalRecipes[recipe.id] ?? null));
  const [rows, setRows] = useState(() => draftRows(recipePortion(recipe, home, home.extras[recipe.id])));
  const nextKey = useRef(rows.length);
  const nextFocus = useRef("");
  const [choosing, setChoosing] = useState(false);
  const [recentAdditions, setRecentAdditions] = useState<IngredientDrop[]>([]);
  const [fallingIngredients, setFallingIngredients] = useState<IngredientDrop[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<"original" | "personal" | null>(null);
  const options = useMemo(() => new Map(
    Array.from(ingredientCatalog.keys()).sort((a, b) => a.localeCompare(b, "fil"))
      .map((name) => [name.toLocaleLowerCase("fil"), name]),
  ), [ingredientCatalog]);
  const knownName = (name: string) => options.get(name.trim().toLocaleLowerCase("fil"));
  const savedBasket = saved ? baskets.find((basket) => basket.recipeId === recipe.id) : undefined;
  const included = new Set(rows.map((row) => row.name.trim().toLocaleLowerCase("fil")).filter(Boolean));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (!nextFocus.current) return;
    const target = dialog.current?.querySelector<HTMLElement>("#" + nextFocus.current);
    target?.focus();
    if (target instanceof HTMLInputElement && target.type === "number") target.select();
    nextFocus.current = "";
  }, [choosing]);

  function backToRecipe() {
    nextFocus.current = "recipe-add";
    setChoosing(false);
  }

  function addIngredients(names: string[], clickDetail: number) {
    if (!names.length) return;
    const additions = names.map((name) => ({
      key: nextKey.current++,
      name,
      amount: "1",
      unit: ingredientCatalog.get(name)?.unit ?? "pc",
      added: true,
    }));
    setRows((current) => [...current, ...additions]);
    setRecentAdditions(additions);
    setFallingIngredients((active) => [...active, ...additions]);
    setError("");
    nextFocus.current = (focusTextField(clickDetail) ? "recipe-qty-" : "recipe-row-") + additions[0].key;
    setChoosing(false);
  }

  function finishDrop(key: number) {
    setFallingIngredients((active) => active.filter((ingredient) => ingredient.key !== key));
  }

  function edit(key: number, fields: Partial<DraftRow>) {
    setRows((current) => current.map((row) => row.key === key ? { ...row, ...fields } : row));
    setError("");
  }

  async function save() {
    if (saving) return;
    if (!rows.length) {
      setError("Add at least one ingredient before saving.");
      return;
    }
    const lines: RecipeEditLine[] = [];
    for (const row of rows) {
      const name = knownName(row.name) ?? row.name.trim();
      if (!name || name in Object.prototype) {
        setError("Enter a name for each ingredient.");
        return;
      }
      if (lines.some((line) => line.name.toLocaleLowerCase("fil") === name.toLocaleLowerCase("fil"))) {
        setError(name + " is listed twice. Combine the quantities in one row.");
        return;
      }
      const qty = Number(row.amount);
      if (!Number.isFinite(qty) || qty <= 0 || qty > 1000000) {
        setError("Enter a quantity greater than zero and up to 1,000,000 for " + name + ".");
        return;
      }
      if (!!row.price !== !!row.lotSize) {
        setError("Enter both the pack size and the pack price for " + name + ".");
        return;
      }
      lines.push({
        name,
        qty,
        unit: ingredientCatalog.get(name)?.unit ?? row.unit,
        ...(row.price ? { lot: { size: Number(row.lotSize), price: Number(row.price) } } : {}),
      });
    }
    const useOriginal = lines.length === original.length && lines.every(
      (line, i) => !line.lot && line.name === original[i].name && line.qty === original[i].qty,
    );
    setSaving(true);
    let issue = "";
    const persisted = await update((latest) => {
      if (JSON.stringify(latest.personalRecipes[recipe.id] ?? null) !== initialVersion) {
        issue = "This recipe changed in another tab. Close and reopen the editor to see the latest version.";
        return latest;
      }
      const next = savePersonalRecipe(latest, recipe.id, useOriginal ? null : lines, today);
      if (!next) issue = "Check each ingredient’s name, quantity and unit.";
      return next ?? latest;
    }, true);
    setSaving(false);
    if (!persisted || issue) {
      setError(issue || "Your recipe couldn’t be saved. Please try again.");
      return;
    }
    setSaved(useOriginal ? "original" : "personal");
  }

  return (
    <dialog
      ref={dialog}
      className="editor-surface recipe-dialog"
      lang="en"
      aria-labelledby="personal-recipe-title personal-recipe-dish"
      onCancel={(event) => {
        if (choosing) { event.preventDefault(); backToRecipe(); }
      }}
      onClose={() => {
        close();
        if (!anchor.isConnected) {
          const next = document.querySelector<HTMLElement>("[data-recipe-opener]") ?? document.getElementById("main-content");
          next?.focus({ preventScroll: true });
        }
      }}
    >
      <header className="recipe-cover">
        <div className="recipe-cover-copy">
          <h2 id="personal-recipe-title" className="editor-title">Make your own recipe</h2>
          <p id="personal-recipe-dish" lang="fil">{recipe.name}</p>
        </div>
        <RecipeCauldron drops={fallingIngredients.slice(0, 1)} onSettled={finishDrop} />
        <button type="button" className="recipe-close" aria-label="Close recipe editor" onClick={() => dialog.current?.close()}>
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <span className="sr-only" role="status">
        {recentAdditions.length === 1 && `${recentAdditions[0].name} added.`}
        {recentAdditions.length > 1 && `${recentAdditions.length} ingredients added.`}
      </span>
      {saved ? (
        <section className="recipe-workspace recipe-saved">
          <div className="recipe-success-mark"><Check size={24} aria-hidden="true" /></div>
          <div role="status"><h3>{saved === "personal" ? "Recipe saved in this browser" : "Original recipe restored"}</h3></div>
          {savedBasket && (
            <p className="recipe-editor-note">
              {savedBasket.cents === null ? (
                <>Add a pantry price for {savedBasket.rows.filter((row) => row.cents === null).map((row) => row.name).join(", ")} to get a shopping estimate.</>
              ) : <>You’ll spend about <strong>{pesos(savedBasket.cents)}</strong> on the ingredients you still need.</>}
            </p>
          )}
          <div className="editor-footer recipe-editor-actions">
            <button type="button" className="editor-action recipe-save" autoFocus onClick={() => dialog.current?.close()}>Done</button>
            <Link className="inline-link" href={"/ulam?ulam=" + encodeURIComponent(recipe.id)} onClick={() => dialog.current?.close()}>
              View recipe
            </Link>
          </div>
        </section>
      ) : choosing ? (
        <RecipeIngredientPicker options={options} included={included} onAdd={addIngredients} onBack={backToRecipe} />
      ) : (
        <form className="recipe-workspace" aria-labelledby="recipe-list-title" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <div className="editor-toolbar recipe-panel-heading">
            <h3 id="recipe-list-title">Ingredients <span className="recipe-count">({included.size})</span></h3>
            <button type="button" id="recipe-add" className="editor-action editor-action-add" onClick={(event) => {
              nextFocus.current = focusTextField(event.detail) ? "recipe-search" : "recipe-pick-title";
              setChoosing(true);
              setError("");
            }}>
              <Plus size={18} aria-hidden="true" /> Add Ingredients
            </button>
          </div>
          <datalist id="recipe-ingredient-names">
            {Array.from(options.values(), (name) => <option key={name} value={name} />)}
          </datalist>
          <ul className="editor-scroll editor-rows recipe-editor-list" aria-label="Recipe ingredients">
            {!rows.length && <li className="recipe-list-empty">Choose Add Ingredients to start your recipe.</li>}
            {rows.map((row, index) => {
              const canonical = knownName(row.name);
              const known = canonical ? ingredientCatalog.get(canonical) : undefined;
              const unit = known?.unit ?? row.unit;
              const amountId = "recipe-qty-" + row.key;
              const custom = !known || Object.hasOwn(home.customIngredients, known.name);
              return (
                <li key={row.key} id={"recipe-row-" + row.key} tabIndex={-1}
                  data-recent={recentAdditions.some((item) => item.key === row.key) || undefined}>
                  <div className="recipe-editor-row" data-added={row.added || undefined}>
                    <div className="editor-item recipe-row-name">
                      <Image src={stickerPath(canonical ?? row.name)} alt="" width={38} height={38} unoptimized />
                      {row.added ? (
                        <input
                          aria-label={"Name of ingredient " + (index + 1)}
                          list="recipe-ingredient-names"
                          placeholder="e.g. Kalamansi"
                          required
                          maxLength={80}
                          value={row.name}
                          onChange={(e) => edit(row.key, { name: e.target.value, lotSize: "", price: "" })}
                        />
                      ) : <label htmlFor={amountId}>{row.name}</label>}
                    </div>
                    <div className="editor-number recipe-quantity" data-choose-unit={row.added && !known || undefined}>
                      <input
                        id={amountId}
                        aria-label={"Quantity of " + (row.name || "new ingredient") + " in " + englishUnit(unit)}
                        type="number"
                        required
                        inputMode="decimal"
                        min=".001"
                        max="1000000"
                        step=".001"
                        value={row.amount}
                        onChange={(e) => edit(row.key, { amount: e.target.value })}
                      />
                      {row.added && !known ? (
                        <select aria-label={"Unit for " + (row.name || "new ingredient")} value={unit}
                          onChange={(e) => edit(row.key, { unit: e.target.value })}>
                          {ingredientUnits.map((u) => <option key={u} value={u}>{englishUnit(u, Number(row.amount))}</option>)}
                        </select>
                      ) : <label className="editor-unit" htmlFor={amountId}>{englishUnit(unit, Number(row.amount))}</label>}
                    </div>
                    <button type="button" className="recipe-remove" aria-label={"Remove " + (row.name || "new ingredient")}
                      onClick={() => {
                        setRows((current) => current.filter((item) => item.key !== row.key));
                        finishDrop(row.key);
                        setRecentAdditions([]);
                        setError("");
                      }}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                  {custom && row.name.trim() && (
                    <details className="recipe-lot">
                      <summary>Market price (optional)</summary>
                      <div className="field-pair">
                        <label>Pack size ({englishUnit(unit)})
                          <input type="number" min=".01" max="1000000" step=".01" inputMode="decimal" value={row.lotSize ?? ""}
                            onChange={(e) => edit(row.key, { lotSize: e.target.value })} />
                        </label>
                        <label>Pack price (₱)
                          <input type="number" min=".01" max="1000000" step=".01" inputMode="decimal" value={row.price ?? ""}
                            onChange={(e) => edit(row.key, { price: e.target.value })} />
                        </label>
                      </div>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
          {error && <p role="alert" className="recipe-form-error">{error}</p>}
          <div className="editor-footer recipe-editor-actions">
            <div className="recipe-footer-details">
              <span className="recipe-serving"><UsersRound size={16} aria-hidden="true" /> Serves 1–3</span>
              {initialVersion !== "null" && <button type="button" className="recipe-reset" onClick={() => {
                setRows(draftRows(original));
                nextKey.current = Math.max(nextKey.current, original.length);
                setRecentAdditions([]);
                setFallingIngredients([]);
                setError("");
              }}>Restore original</button>}
            </div>
            <button className="editor-action recipe-save" type="submit" disabled={saving}><Check size={18} aria-hidden="true" />
              {saving ? "Saving…" : "Save recipe permanently"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export function RecipeEditorProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  return (
    <EditorContext.Provider value={setRequest}>
      {children}
      {request && <Editor request={request} close={() => setRequest(null)} />}
    </EditorContext.Provider>
  );
}
