"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronDown, Info } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useKitchen } from "./Kitchen";
import { PurchaseDetail, StartList } from "./DishReceipt";
import { SwapChoices } from "./MealChoices";
import { CookingSteps } from "./CookingSteps";
import { RecipeIngredientRow, type CheckIngredient } from "./RecipeIngredientRow";
import { RecipeNotebook } from "./RecipeNotebook";
import { OptionalIngredientPicker } from "./OptionalIngredientPicker";
import { EditRecipeButton } from "./PersonalRecipeEditor";
import { DateLabel } from "./KitchenShell";
import { regions } from "@/lib/regions";
import { bandByKey } from "@/lib/servings";
import { costBasket, needsFor, optionalNames, extraIngredientOptions, cookingAmount, pesos, roundQty, type Basket, type BasketRow, type PersonalIngredient } from "@/lib/basket";
import { RECIPES } from "@/lib/recipes";
import { recipeSwap } from "@/lib/recipe-options";
import { calculateRecipeNutrition, recipeNutritionNote } from "@/lib/nutrition";

const nutrientsInGrams = [
  ["protein", "Protein"], ["fat", "Fat"], ["carbs", "Carbs"], ["fiber", "Fiber"],
] as const;

type Props = {
  basket: Basket;
  reason?: ReactNode;
  shoppingAction?: ReactNode;
  featured?: boolean;
  anchorId?: string;
  label?: string;
  catalog?: boolean;
  onEditOptions?: () => void;
  onCheck?: CheckIngredient;
};

export function MealCard({
  basket,
  reason,
  shoppingAction,
  featured = false,
  anchorId,
  label,
  catalog = false,
  onEditOptions,
  onCheck,
}: Props) {
  const { home, update, band, market, today, ingredientCatalog } = useKitchen();
  const missing = basket.rows.filter((r) => r.shortage > 0);
  const card = useRef<HTMLElement>(null);
  const sources = useRef<HTMLDetailsElement>(null);
  const [tab, setTab] = useState("recipe");
  const [extraNotice, setExtraNotice] = useState("");
  const [pendingExtras, setPendingExtras] = useState<Record<string, { checked: boolean }>>({});
  const recipe = RECIPES.find((r) => r.id === basket.recipeId)!;
  const replacement = recipeSwap(recipe.id, basket.swapId)?.to;
  const notebook = featured || catalog;
  const originalOptions = basket.personal ? [] : optionalNames(recipe);
  const hasBastingOil = originalOptions.includes("Atsuete oil");
  const savedExtras = home.extras[recipe.id] || [];
  const extras = hasBastingOil && home.mixAnnatto && !savedExtras.includes("Atsuete oil")
    ? [...savedExtras, "Atsuete oil"] : savedExtras;
  const originalChoices = originalOptions.length
    ? needsFor(recipe, band.multiplier, originalOptions).filter(need => originalOptions.includes(need.name))
    : [];
  const savedChoices = extraIngredientOptions(recipe, home).map(need => ({ ...need, qty: roundQty(need.qty * band.multiplier) }));
  const options = [...originalChoices, ...savedChoices];
  const optionalNamesInCard = new Set(options.map(need => need.name));
  const optionalChoices = options.filter(i => notebook || !extras.includes(i.name) || i.name === replacement);
  // Keep the switches in place when the notebook gains or loses a priced ingredient.
  const includedRows = basket.rows.filter(row => extras.includes(row.name) && optionalNamesInCard.has(row.name) && row.name !== replacement);
  const nutrition = calculateRecipeNutrition(recipe);
  const nutritionNote = recipeNutritionNote(recipe);
  const previous = market?.previous;
  const previousBasket =
    previous && costBasket(recipe, band.multiplier, home, previous.prices, previous.date, extras, today);
  const baseCents =
    band.multiplier === 1
      ? basket.cents
      : costBasket(recipe, 1, home, market?.prices || {}, market?.date || "", extras, today).cents;
  const tag =
    basket.cents === null
      ? "bg-gray-100 text-gray-600"
      : baseCents !== null && baseCents <= 15000
        ? "bg-emerald-500 text-white"
        : baseCents !== null && baseCents <= 22000
          ? "bg-amber-500 text-white"
          : "bg-rose-500 text-white";
  const homemade = hasBastingOil
    ? costBasket(
        recipe,
        band.multiplier,
        { ...home, mixAnnatto: !home.mixAnnatto },
        market?.prices || {},
        market?.date || "",
        extras,
        today,
      )
    : null;

  async function toggleExtra(name: string, checked: boolean, addition?: PersonalIngredient) {
    onEditOptions?.();
    const change = { checked };
    setPendingExtras((pending) => ({ ...pending, [name]: change }));
    let notice = "";
    try {
      await update((h) => {
        const names = h.extras[recipe.id] || [];
        const saved = h.optionalIngredients[recipe.id] || [];
        if (checked && h.avoided.includes(name)) {
          notice = `Nasa listahan ng iniiwasan mo ang ${name}.`;
          return h;
        }
        let kitchen = h;
        if (addition && !saved.some(item => item.name === name))
          kitchen = { ...h, optionalIngredients: { ...h.optionalIngredients, [recipe.id]: [...saved, addition] } };
        if (hasBastingOil && name === "Atsuete oil" && !checked && h.mixAnnatto)
          kitchen = { ...kitchen, mixAnnatto: false };
        if (names.includes(name) === checked) return kitchen;
        const selected = checked ? [...names, name] : names.filter((n) => n !== name);
        if (featured && checked) {
          const priced = costBasket(
            recipe, bandByKey(h.band).multiplier, kitchen, market?.prices || {}, market?.date || "", selected, today,
          );
          if (priced.cents === null) notice = `Hindi pa makuwenta ang gastos kapag kasama ang ${name}.`;
          else if (h.cap !== null && priced.cents > h.cap) {
            notice = `Kapag may ${name}, ${pesos(priced.cents)} ang gastos. Lampas ito sa badyet mong ${pesos(h.cap)}.`;
          }
          if (notice) return kitchen;
        }
        return { ...kitchen, extras: { ...h.extras, [recipe.id]: selected } };
      });
      setExtraNotice(notice);
    } finally {
      setPendingExtras((pending) => {
        if (pending[name] !== change) return pending;
        const next = { ...pending };
        delete next[name];
        return next;
      });
    }
  }

  function ingredientRow(row: BasketRow) {
    const old = previousBasket?.rows.find((r) => r.name === row.name)?.cents;
    return (
      <RecipeIngredientRow
        key={row.name}
        recipe={recipe}
        row={row}
        notebook={notebook}
        onCheck={onCheck}
        multiplier={basket.multiplier}
        delta={row.cents != null && old != null ? row.cents - old : 0}
        onRemove={
          optionalNamesInCard.has(row.name) && row.name !== replacement
            ? () => toggleExtra(row.name, false)
            : undefined
        }
      />
    );
  }

  function openIngredient(name: string, quote = false) {
    const row = Array.from(card.current?.querySelectorAll<HTMLElement>("[data-ingredient]") || [])
      .find((el) => el.dataset.ingredient === name);
    if (!row) return;
    setTab("recipe");
    if (sources.current) sources.current.open = false;
    if (row instanceof HTMLDetailsElement) row.open = true;
    const disclosure = row.querySelector<HTMLButtonElement>(".notebook-price");
    if (disclosure?.getAttribute("aria-expanded") === "false") disclosure.click();
    const editor = quote ? row.querySelector<HTMLDetailsElement>(".quote-edit") : null;
    if (editor) editor.open = true;
    requestAnimationFrame(() => {
      const control = editor?.querySelector("summary") ?? disclosure ?? row.querySelector("summary");
      control?.focus({ preventScroll: true });
      control?.scrollIntoView({ block: "center" });
    });
  }

  const dishTools = !notebook && (
    <div className="dish-tools">
      <details className="price-sources" ref={sources}>
        <summary>Price sources</summary>
        <div className="source-receipt">
          {market && (
            <p className="source-location">
              Batayang presyo sa {regions[home.region]} · <DateLabel day={market.date} />
              {market.date < today && " · Nakaraang tala"}
            </p>
          )}
          {basket.rows.map((row) => (
            <div key={row.name}>
              <b>{row.name}</b>
              {row.purchases.length ? (
                <PurchaseDetail row={row} />
              ) : (
                <p>
                  {row.shortage === 0
                    ? "Nasa bahay. Walang bibilhin."
                    : "Wala pang presyong magagamit."}
                </p>
              )}
              <button
                type="button"
                className="inline-link"
                onClick={() => openIngredient(row.name, true)}
              >
                Iba ang presyo sa amin<span className="sr-only"> para sa {row.name}</span>
              </button>
            </div>
          ))}
        </div>
      </details>
    </div>
  );

  const cardActions = (
    <fieldset className="button-row card-actions" aria-label="Recipe actions" disabled={Object.keys(pendingExtras).length > 0}>
      {shoppingAction ?? <StartList basket={basket} showArrow={!featured} />}
    </fieldset>
  );

  return (
    <article
      ref={card}
      id={anchorId}
      tabIndex={anchorId ? -1 : undefined}
      className="meal-card animate-card-enter"
      aria-label={basket.name}
      data-featured={notebook || undefined}
    >
      <Card className="mx-auto w-full max-w-2xl overflow-hidden border-amber-100 bg-white shadow-sm transition-shadow hover:shadow-md">
        <CardContent className="p-5 sm:p-6">
          {!catalog && <div className="daily-dish-title">
            <div>
              {label && <p className="daily-pick-label" lang="fil">{label}</p>}
              <h2 className="text-lg font-bold leading-tight text-gray-950 sm:text-xl">{basket.name}</h2>
            </div>
            <div className="dish-price" aria-live="polite" aria-atomic="true">
              <small>Estimated spend</small>
              <strong className={"receipt-total rounded-full px-3 py-1.5 text-sm font-bold " + tag}>
                {basket.cents === null ? "Price unavailable" : pesos(basket.cents)}
              </strong>
            </div>
          </div>}
          {dishTools}
          {!notebook && (
            <p className="serving-note">
              🍽️ {band.label} · {missing.length} sangkap na bibilhin ·{" "}
              {home.riceGrams ? "kasama ang bigas" : "ulam lang"}
            </p>
          )}
          {reason && (
            <p className="dish-why rounded-lg bg-amber-50" lang="fil">
              <b className="reason-label">Bakit?</b>{" "}<span>{reason}</span>
            </p>
          )}
          {!notebook && cardActions}
          <Tabs className="recipe-tabs" value={tab} onValueChange={setTab}>
            <TabsList aria-label={`Mga detalye ng ${recipe.name}`}>
              <TabsTrigger value="recipe">Recipe</TabsTrigger>
              <TabsTrigger value="cooking" lang="fil">Paano magluto?</TabsTrigger>
              <TabsTrigger value="nutrition">Nutrition Facts</TabsTrigger>
            </TabsList>
            <div className="recipe-panel">
              <TabsContent value="recipe" forceMount hidden={tab !== "recipe"}>
                {notebook ? (
                  <RecipeNotebook
                    recipe={recipe} basket={basket} rows={basket.rows.filter(row => !includedRows.includes(row))}
                    checklist={!!onCheck} ingredientRow={ingredientRow}
                  />
                ) : (
                  <div className="recipe-tools">
                    <EditRecipeButton recipe={recipe} personal={!!basket.personal} />
                  </div>
                )}
                {notebook && optionalChoices.length > 0 && (
                  <div className="notebook-extra-heading">
                    <h4 lang="fil">Opsyonal</h4>
                    <span lang="en">Include in recipe</span>
                  </div>
                )}
                <ul
                  className={notebook ? "receipt-lines recipe-extras" : "receipt-lines"}
                  aria-label={notebook ? "Optional ingredients" : "Ingredients, pantry stock and purchases"}
                >
                  {!notebook && basket.rows.map(ingredientRow)}
                  {optionalChoices.map((i) => (
                    <li key={i.name}>
                      {notebook ? (
                        <label className="notebook-extra">
                          <span lang="fil"><b>{i.name === replacement ? "Extra " + i.name : i.name}</b> · {cookingAmount(recipe, i, basket.multiplier)}</span>
                          <input
                            className="recipe-include-input" type="checkbox" role="switch" {...{ switch: "" }}
                            lang="en" aria-label={`Include ${i.name === replacement ? "extra " : ""}${i.name} in recipe`}
                            checked={pendingExtras[i.name]?.checked ?? extras.includes(i.name)}
                            onChange={(event) => void toggleExtra(i.name, event.currentTarget.checked)}
                          />
                          <span className="recipe-include-track" aria-hidden="true" />
                        </label>
                      ) : <label className="optional-row">
                        <input
                          type="checkbox"
                          checked={extras.includes(i.name)}
                          onChange={(e) => toggleExtra(i.name, e.target.checked)}
                          aria-label={"Include " + i.name}
                        />
                        <span className="ingredient-name">
                          {i.name === replacement ? "Extra " + i.name : i.name}{" "}
                          <small>Recipe needs {cookingAmount(recipe, i, basket.multiplier)}</small>{" "}
                          <span className="optional-tag">optional</span>
                        </span>
                        <span aria-hidden="true">—</span>
                      </label>}
                    </li>
                  ))}
                  {notebook && <li>
                    <OptionalIngredientPicker catalog={ingredientCatalog} multiplier={band.multiplier}
                      excluded={new Set([...basket.rows.map(row => row.name), ...options.map(need => need.name), ...home.avoided])}
                      onAdd={item => void toggleExtra(item.name, true, item)} />
                  </li>}
                </ul>
                {notebook && includedRows.length > 0 && (
                  <div className="recipe-notebook optional-receipt" lang="fil">
                    <div className="notebook-page">
                      <ul className="notebook-lines" aria-label="Mga kasamang opsyonal na sangkap">{includedRows.map(ingredientRow)}</ul>
                    </div>
                  </div>
                )}
                {notebook && (
                  <p className="form-message" role="status" lang="fil">{extraNotice}</p>
                )}
                <SwapChoices basket={basket} />
                {homemade && (
                  <details className="fold">
                    <summary>Alternatibo sa atsuete oil</summary>
                    <p>
                      Painitin ang mantika at ihalo ang atsuete powder.{" "}
                      <a className="inline-link" href="https://pagkainpinoy.com/recipes/chicken-inasal/">
                        Batayan ng timpla
                      </a>
                    </p>
                    <button
                      className="secondary"
                      onClick={() => update((h) => {
                        const selected = h.extras[recipe.id] || [];
                        return { ...h, mixAnnatto: !h.mixAnnatto, extras: {
                          ...h.extras, [recipe.id]: selected.includes("Atsuete oil") ? selected : [...selected, "Atsuete oil"],
                        } };
                      })}
                    >
                      {home.mixAnnatto ? "Gumamit ng handang atsuete oil" : "Timplahin sa bahay"} ·{" "}
                      {homemade.cents === null ? "Kulang ang presyo" : pesos(homemade.cents)}
                      {homemade.cents !== null &&
                        basket.cents !== null &&
                        homemade.cents < basket.cents &&
                        " (tipid ng " + pesos(basket.cents - homemade.cents) + ")"}
                    </button>
                  </details>
                )}
                {notebook && cardActions}
              </TabsContent>
              <TabsContent value="cooking" forceMount hidden={tab !== "cooking"}>
                <CookingSteps recipe={recipe} basket={basket} inline />
              </TabsContent>
              <TabsContent value="nutrition">
                <div className="recipe-nutrition" lang="en">
                  <div className="nutrition-heading">
                    <h3>Per serving</h3>
                    <span>½ of the original recipe{nutritionNote && <> · {nutritionNote}</>}</span>
                  </div>
                  <dl className="nutrition-grid" aria-label="Estimated nutrition per serving">
                    <div className="nutrition-energy">
                      <dt>Calories</dt>
                      <dd>{nutrition.calories}<small> kcal</small></dd>
                    </div>
                    {nutrientsInGrams.map(([key, label]) => (
                      <div key={key} className="nutrition-amount">
                        <dt>{label}</dt>
                        <dd>{nutrition[key]}<small> g</small></dd>
                      </div>
                    ))}
                  </dl>
                  <details className="nutrition-note">
                    <summary>
                      <Info size={15} aria-hidden="true" />
                      How we estimate these values
                      <ChevronDown size={15} className="nutrition-chevron" aria-hidden="true" />
                    </summary>
                    <p>We use the edible portion of the original ingredients. Your serving size, ingredient
                      brands, and cooking method can change the estimate. Rice, sides, optional extras,
                      and personal recipe changes are excluded.{nutritionNote === "Absorbed frying oil excluded" &&
                      " Oil absorbed during frying and any dipping sauce are extra. For breaded dishes, we count the full coating listed in the recipe."}</p>
                    <p>Food composition data from the{" "}
                      <a href="https://i.fnri.dost.gov.ph/fct/library">Philippine Food Composition Tables</a>
                      {" "}and <a href="https://fdc.nal.usda.gov/">USDA FoodData Central</a>.</p>
                  </details>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </article>
  );
}
