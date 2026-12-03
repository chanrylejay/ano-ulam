"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useKitchen } from "./Kitchen";
import { PurchaseDetail, PurchaseSourceNote } from "./DishReceipt";
import { costBasket, pesos, showQty, type Basket } from "@/lib/basket";
import { onePurchaseChoices, targetPrice } from "@/lib/meal-finder";
import { RECIPES, type Recipe, type PriceMap } from "@/lib/recipes";
import { recipeSwap, swaps } from "@/lib/recipe-options";
import type { Household } from "@/lib/household";

function priceVariant(
  recipe: Recipe,
  variant: string,
  home: Household,
  multiplier: number,
  prices: PriceMap,
  date: string,
  today: string,
) {
  return costBasket(
    recipe,
    multiplier,
    { ...home, swaps: { ...home.swaps, [recipe.id]: variant } },
    prices,
    date,
    home.extras[recipe.id],
    today,
  );
}
export function SwapChoices({ basket }: { basket: Basket }) {
  const { home, update, band, today, market } = useKitchen();
  const recipe = RECIPES.find((r) => r.id === basket.recipeId)!;
  const selected = recipeSwap(recipe.id, basket.swapId);
  const options = swaps.filter((s) => s.recipes.includes(recipe.id));
  if (basket.personal || !options.length) return null;
  const original = selected
    ? priceVariant(recipe, "", home, band.multiplier, market?.prices || {}, market?.date || "", today)
    : basket;
  const choices = options
    .map((s) => ({
      s,
      estimate: priceVariant(
        recipe,
        s.id,
        home,
        band.multiplier,
        market?.prices || {},
        market?.date || "",
        today,
      ),
    }))
    .filter(
      ({ s, estimate }) =>
        s.id === selected?.id ||
        (estimate.cents !== null &&
          !estimate.rows.some((r) => home.avoided.includes(r.name)) &&
          (original.cents === null || estimate.cents < original.cents)),
    );
  if (!choices.length) return null;
  return (
    <details className="fold" open={selected ? true : undefined}>
      <summary>{selected ? "Gamit ang " + selected.to : "Mas murang pamalit"}</summary>
      {choices.map(({ s, estimate }) => (
        <div key={s.id} className="choice-line">
          <p>
            <b>{s.to}</b> kapalit ng {s.from.toLocaleLowerCase()}.{" "}
            {estimate.cents !== null && (
              <>
                Bibilhin sa buong luto <b>{pesos(estimate.cents)}</b>.
              </>
            )}{" "}
            {original.cents !== null && estimate.cents !== null && estimate.cents < original.cents && (
              <>
                Tipid ng <b>{pesos(original.cents - estimate.cents)}</b>.
              </>
            )}
          </p>
          <button
            className="secondary"
            onClick={() =>
              update((h) => ({ ...h, swaps: { ...h.swaps, [recipe.id]: selected?.id === s.id ? "" : s.id } }))
            }
          >
            {selected?.id === s.id ? "Ibalik ang " + s.from : "Gamitin ang " + s.to}
          </button>
        </div>
      ))}
    </details>
  );
}

export function TodaySavings({ dishes }: { dishes: Basket[] }) {
  const { home, today, market, band, update, ingredientCatalog } = useKitchen();
  const candidate = useMemo(() => {
    const best = Math.min(...dishes.map((dish) => dish.cents ?? Infinity));
    const variants = swaps.flatMap((s) =>
      s.recipes.map((recipeId) => ({ recipeId, id: s.id, from: s.from, to: s.to })),
    );
    if (!home.mixAnnatto)
      variants.push({
        recipeId: "chicken-inasal",
        id: "homemade-annatto",
        from: "handang atsuete oil",
        to: "mantika at atsuete powder",
      });
    const options = variants.flatMap((s) => {
      const id = s.recipeId;
      const dish = dishes.find((item) => item.recipeId === id);
      if (!dish || home.personalRecipes[id] || home.swaps[id] === s.id) return [];
      const recipe = RECIPES.find((r) => r.id === id)!;
      const b =
        s.id === "homemade-annatto"
          ? costBasket(
              recipe,
              band.multiplier,
              { ...home, mixAnnatto: true },
              market?.prices || {},
              market?.date || "",
              home.extras[id],
              today,
            )
          : priceVariant(
              recipe,
              s.id,
              home,
              band.multiplier,
              market?.prices || {},
              market?.date || "",
              today,
            );
      const base = dish.cents ?? Infinity;
      return b.cents !== null &&
        b.cents < best &&
        b.cents < base &&
        (home.cap === null || b.cents <= home.cap) &&
        !b.rows.some((r) => home.avoided.includes(r.name))
        ? [{ s, b }]
        : [];
    });
    return options.sort((a, b) => a.b.cents! - b.b.cents!)[0];
  }, [home, dishes, today, market, band.multiplier]);
  const hits = Object.keys(home.targets).filter((name) => {
    const need = ingredientCatalog.get(name);
    return (
      need &&
      targetPrice(home, need, market?.prices || {}, market?.date || "")?.met &&
      dishes.some((b) => b.rows.some((r) => r.name === name && r.shortage > 0))
    );
  });
  const hasDinnerPlan = home.planChoices[today] || home.planSides[today];
  if (!candidate && !hits.length && !hasDinnerPlan) return null;
  return (
    <div className="today-savings">
      {candidate && (
        <p className="notice">
          <b>
            {candidate.b.name} · {pesos(candidate.b.cents!)}
          </b>{" "}
          kung {candidate.s.to.toLocaleLowerCase()} ang gagamitin sa halip na{" "}
          {candidate.s.from.toLocaleLowerCase()}.{" "}
          <button
            className="inline-link"
            onClick={() =>
              update((h) =>
                candidate.s.id === "homemade-annatto"
                  ? { ...h, mixAnnatto: true }
                  : { ...h, swaps: { ...h.swaps, [candidate.b.recipeId]: candidate.s.id } },
              )
            }
          >
            Piliin ang pamalit
          </button>
        </p>
      )}
      {hits.map((name) => (
        <p key={name} className="market-note">
          <b>Pasok sa target mo ang {name.toLocaleLowerCase()}.</b>{" "}
          <Link className="inline-link" href={"/ulam?sangkap=" + encodeURIComponent(name)}>
            Mga ulam na magagamit ito
          </Link>
        </p>
      ))}
      {hasDinnerPlan && (
        <p>
          <Link className="inline-link" href="/linggo">
            Tingnan ang pinlano mong hapunan ngayon
          </Link>
        </p>
      )}
    </div>
  );
}

export function OnePurchase({
  eligible,
  expanded,
  openDish,
}: {
  eligible: Basket[];
  expanded: boolean;
  openDish: (id: string) => void;
}) {
  const groups = useMemo(() => onePurchaseChoices(eligible), [eligible]);
  return (
    <details className="sheet finder-fold" id="isang-bili" open={expanded || undefined}>
      <summary>Recipes one purchase away</summary>
      {groups.length ? (
        <>
          <p className="market-note">You already have the other ingredients.</p>
          {groups.map(({ row, dishes }) => (
            <div key={row.name + row.buy} className="choice-line">
              <b>
                {row.name} · {showQty(row.buy, row.unit, "en")} · {pesos(row.cents!)}
              </b>
              {row.purchases.length === 1 && row.purchases[0].count === 1 ? (
                <small className="purchase-note" lang="fil">
                  <PurchaseSourceNote offer={row.purchases[0].offer} />
                </small>
              ) : (
                <PurchaseDetail row={row} language="en" />
              )}
              <p className="one-purchase-label">Choose a recipe</p>
              <div className="choice-links">
                {dishes.map((b) => (
                  <button className="inline-link" key={b.recipeId} onClick={() => openDish(b.recipeId)}>
                    {b.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      ) : (
        <p>
          No recipes are one purchase away within this week’s budget.{" "}
          <Link className="inline-link" href="/pantry">
            Update your fridge
          </Link>{" "}
          to see what you can make.
        </p>
      )}
    </details>
  );
}
