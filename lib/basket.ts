import { regionalSource, type Region } from "./regions.ts";
import { recipeSwap, sides, type SideId } from "./recipe-options.ts";
import { scaleAmount } from "./servings.ts";
import { marketOfferSource } from "./market-summary.ts";
import { RECIPES, pantryRole, type Recipe, type RecipeIngredient, type PriceMap } from "./recipes.ts";
import { numberAtStart, packaged, pantryQuantity, stapleUnits } from "./grocery-units.ts";
import { cheapestPurchase, roundQty, type Offer, type Purchase } from "./purchase.ts";
import { groceryOffers, shopSukiOffers } from "./shopsuki.ts";
export { cheapestPurchase, roundQty, type Offer, type Purchase } from "./purchase.ts";
export type Stock = { qty: number; enough?: number; useBy?: string; datedQty?: number; checklistQty?: number };
export type PersonalIngredient = { name: string; qty: number };
export type Kitchen = {
  region?: Region;
  swaps?: Record<string, string>;
  personalRecipes?: Record<string, PersonalIngredient[]>;
  optionalIngredients?: Record<string, PersonalIngredient[]>;
  customIngredients?: Record<string, string>;
  marketName?: string;
  riceGrams?: number;
  mixAnnatto?: boolean;
  stock: Record<string, Stock>;
  offers: Record<string, Offer[]>;
};
export type Need = {
  name: string;
  qty: number;
  unit: string;
  daKey?: string;
  fallback?: number;
  section: string;
};
export type BasketRow = Need & {
  owned: number;
  shortage: number;
  buy: number;
  cents: number | null;
  purchases: Purchase[];
};
export type Basket = {
  personal?: boolean;
  swapId?: string;
  side?: SideId;
  region?: Region;
  recipeId: string;
  name: string;
  multiplier: number;
  rows: BasketRow[];
  cents: number | null;
};
// Some stock can expire before a newly purchased pack of the same ingredient.
export function usableStock(stock: Stock | undefined, day: string): Stock | undefined {
  if (!stock?.useBy || !day || stock.useBy >= day) return stock;
  const qty = Math.max(0, stock.qty - (stock.datedQty ?? stock.qty));
  if (!qty) return undefined;
  return stock.checklistQty ? { qty, checklistQty: Math.min(qty, stock.checklistQty) } : { qty };
}
export const pesos = (cents: number) =>
  "₱" +
  (cents / 100).toLocaleString("en-PH", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });

const pesoWords: Partial<Record<number, string>> = {
  1: "piso",
  2: "dos",
  3: "tres",
  4: "4 pesos",
  5: "limang piso",
  6: "6 pesos",
  7: "7 pesos",
  8: "otso pesos",
  9: "9 pesos",
  10: "sampong piso",
  20: "bente",
  50: "singkwenta",
  100: "isang daan",
};

export function pesosForReason(cents: number) {
  const whole = Math.round(cents / 100);
  if (whole === 0 && cents > 0) return "wala pang piso";
  return pesoWords[whole] ?? pesos(whole * 100);
}

const savingsMilestones = [20, 50, 100];

export function savingsForReason(cents: number) {
  const whole = Math.round(cents / 100);
  const milestone = savingsMilestones.find((amount) => Math.abs(whole - amount) <= amount / 10);
  if (milestone === undefined) return pesosForReason(cents);

  const words = milestone === 50 ? "singkwenta pesos" : pesosForReason(milestone * 100);
  if (cents === milestone * 100) return words;
  return `${cents < milestone * 100 ? "halos" : "mahigit"} ${words}`;
}

const englishUnits: Record<string, [string, string]> = {
  pc: ["piece", "pieces"], ulo: ["head", "heads"], tali: ["bunch", "bunches"], takal: ["scoop", "scoops"],
};

export function englishUnit(unit: string, amount = 2) {
  return englishUnits[unit]?.[amount === 1 ? 0 : 1] ?? unit;
}

export function showQty(n: number, unit: string, language: "fil" | "en" = "fil") {
  const amount = roundQty(n);
  const label = language === "en" ? englishUnit(unit, amount) : unit === "pc" ? "piraso" : unit;
  return amount.toLocaleString("en-PH", { maximumFractionDigits: 3 }) + " " + label;
}
const LOCAL_ESTIMATE_DATE = "2026-07-30";
const STALL_DATE = "2026-11-26";
const quoted = (size: number, price: number, source: string, date: string, label?: string): Offer => ({
  size, price, source, date, label,
});
const tingi = (size: number, price: number, label: string, date = LOCAL_ESTIMATE_DATE) =>
  quoted(size, price, "Tantiyang palengke", date, label);
const example = (size: number, price: number, label: string) =>
  quoted(size, price, "Halimbawang tingi ni Chan", STALL_DATE, label);
const otherOffers: Record<string, Offer[]> = {
  "Puso ng saging": [tingi(1, 17.5, "1 puso")],
  "Siling labuyo": [tingi(2, 2, "2 sili")],
  Kintsay: [tingi(1, 6, "1 tangkay")],
};
function produceSection(name: string) {
  if (/chicken|pork|beef|liempo|atay|hotdog/i.test(name)) return "Karne";
  if (/bangus|tilapia|galunggong|tamban/i.test(name)) return "Isda";
  return "Gulay at rekado";
}
function ingredientNeed(i: RecipeIngredient): Need {
  const pack = packaged[i.name];
  let qty = i.qty,
    unit: string = i.unit;
  const amount = numberAtStart(i.amount);
  if (pack) {
    qty *= pack[0];
    unit = pack[1];
  } else if (["Sibuyas", "Kalamansi", "Luya"].includes(i.name)) {
    qty = amount;
    unit = "pc";
  } else if (i.name === "Bawang") {
    qty = i.amount.includes("clove") ? amount / 10 : amount;
    unit = "ulo";
  } else if (i.unit === "kg") {
    qty = (/kg$/.test(i.amount) ? amount : i.qty) * 1000;
    unit = "g";
  } else if (i.unit === "pcs") {
    unit = i.name === "Bagoong alamang" ? "takal" : "pc";
    if (unit === "takal") qty *= 2;
  }
  return {
    name: i.name,
    qty: roundQty(qty),
    unit,
    daKey: i.daKey || undefined,
    fallback: i.fallbackPrice,
    section: pack || i.name === "Itlog" ? "Grocery at panimpla" : produceSection(i.name),
  };
}
function pantryNeed(name: string, amount: string): Need {
  return {
    name,
    ...pantryQuantity(name, amount),
    daKey: name === "Bell pepper" ? "Bell Pepper (Red)" : undefined,
    section: stapleUnits[name] ? "Grocery at panimpla" : "Gulay at rekado",
  };
}

export function needsFor(
  recipe: Recipe,
  multiplier: number,
  extras: string[] = [],
  mixAnnatto = false,
  swapId?: string,
  side?: SideId,
  riceGrams = 0,
): Need[] {
  const ingredients = recipe.ingredients
    .filter((i) => !i.optional || extras.includes(i.name))
    .map(ingredientNeed);
  for (const i of recipe.pantryItems) {
    const role = pantryRole(recipe, i.name);
    const homemadeOil = mixAnnatto && i.name === "Atsuete oil";
    if (role === "hidden" || (role === "optional" && !extras.includes(i.name) && !homemadeOil)) continue;
    if (homemadeOil) {
      const oil = pantryNeed("Mantika", i.amount);
      ingredients.push(oil, pantryNeed("Atsuete powder", String((oil.qty / 120) * 3) + " tsp"));
    } else ingredients.push(pantryNeed(i.name, i.amount));
  }
  const swap = recipeSwap(recipe.id, swapId);
  if (swap) {
    const index = ingredients.findIndex((n) => n.name === swap.from);
    const replacement = ingredientByName(swap.to);
    if (index >= 0 && replacement)
      ingredients[index] = { ...replacement, qty: roundQty(ingredients[index].qty * swap.ratio) };
  }
  return scalePortion(ingredients, multiplier, side, riceGrams);
}

function scalePortion(items: Need[], multiplier: number, side?: SideId, riceGrams = 0) {
  if (side) {
    const extra = sides[side];
    items.push({ ...ingredientByName(extra.ingredient)!, qty: extra.grams });
  }
  if (riceGrams) items.push({ ...riceNeed, qty: riceGrams });
  const combined = new Map<string, Need>();
  for (const i of items) {
    const previous = combined.get(i.name);
    combined.set(i.name, {
      ...i,
      daKey: i.daKey ?? previous?.daKey,
      qty: roundQty((previous?.qty || 0) + i.qty * multiplier),
    });
  }
  return Array.from(combined.values());
}
// Match the recipe's kitchen measure against this basket, including older saved lists.
export function cookingAmount(recipe: Recipe, row: Need, multiplier: number) {
  const pantry = recipe.pantryItems.find(
    (p) => p.name === row.name && pantryRole(recipe, p.name) !== "hidden",
  );
  const ingredient = recipe.ingredients.find((i) => i.name === row.name);
  const amount = pantry?.amount ?? ingredient?.amount;
  const base = pantry ? pantryNeed(pantry.name, pantry.amount) : ingredient && ingredientNeed(ingredient);
  if (!amount || !base || base.unit !== row.unit || roundQty(base.qty * multiplier) !== row.qty) {
    return showQty(row.qty, row.unit);
  }
  return scaleAmount(amount, multiplier)
    .replace(/\b1\/2\b/g, "½")
    .replace(/\b1\/4\b/g, "¼")
    .replace(/\b3\/4\b/g, "¾")
    .replace(/\b2\/3\b/g, "⅔")
    .replace(/\b1\/3\b/g, "⅓")
    .replace(/\btsp\b/g, "kutsarita")
    .replace(/\btbsp\b/g, "kutsara")
    .replace(/\bcups?\b/g, "tasa")
    .replace(/\bpcs?\b/g, "piraso")
    .replace(/\bcloves?\b/g, "butil");
}

export function purchaseAmount({ offer, count }: Purchase, unit: string) {
  return offer.perKg
    ? showQty(count * offer.size, unit) + " sa timbang"
    : count + " × " + showQty(offer.size, unit);
}

export function optionalNames(recipe: Recipe) {
  return Array.from(
    new Set([
      ...recipe.ingredients.filter((i) => i.optional).map((i) => i.name),
      ...recipe.pantryItems.filter((i) => pantryRole(recipe, i.name) === "optional").map((i) => i.name),
    ]),
  );
}
export const ingredients = new Map<string, Need>();
for (const recipe of RECIPES)
  for (const n of needsFor(recipe, 1, optionalNames(recipe))) {
    if (!ingredients.has(n.name) || n.daKey) ingredients.set(n.name, n);
  }
export const riceNeed: Need = {
  name: "Bigas",
  qty: 0,
  unit: "g",
  daKey: "Regular Milled",
  section: "Bigas",
};
ingredients.set("Bigas", riceNeed);
ingredients.set("Berdeng papaya", { name: "Berdeng papaya", unit: "g", qty: 0, section: "Gulay at rekado" });
function ingredientByName(name: string) {
  return ingredients.get(name);
}

export const ingredientUnits = ["pc", "g", "ml", "ulo", "tali", "takal"];

export function kitchenIngredients(kitchen: Pick<Kitchen, "customIngredients">) {
  const custom = Object.entries(kitchen.customIngredients || {});
  if (!custom.length) return ingredients;
  const catalog = new Map(ingredients);
  for (const [name, unit] of custom) {
    if (!catalog.has(name)) catalog.set(name, { name, unit, qty: 0, section: "Iba pang sangkap" });
  }
  return catalog;
}

// Base quantities for one 1–3 person batch. Rice and planned sides are priced separately.
export function recipePortion(recipe: Recipe, kitchen: Kitchen, extras: string[] = []) {
  const original = needsFor(recipe, 1, extras, kitchen.mixAnnatto, kitchen.swaps?.[recipe.id]);
  const personal = kitchen.personalRecipes?.[recipe.id];
  if (!personal) return original;
  const catalog = kitchenIngredients(kitchen);
  return personal.map(({ name, qty }) => ({
    ...(original.find((need) => need.name === name) ?? catalog.get(name)!),
    qty,
  }));
}

// A saved personal recipe can promote an optional ingredient into its base portion.
export function extraIngredientOptions(recipe: Recipe, kitchen: Kitchen): Need[] {
  const saved = kitchen.optionalIngredients?.[recipe.id];
  if (!saved?.length) return [];
  const occupied = new Set(recipePortion(recipe, kitchen).map(need => need.name));
  if (!kitchen.personalRecipes?.[recipe.id]) {
    for (const name of optionalNames(recipe)) occupied.add(name);
  }
  const catalog = kitchenIngredients(kitchen);
  return saved.flatMap(({ name, qty }) => {
    const need = catalog.get(name);
    return need && !occupied.has(name) ? [{ ...need, qty }] : [];
  });
}

export function offersFor(need: Need, kitchen: Kitchen, market: PriceMap, date: string): Offer[] {
  const personal = (kitchen.offers[need.name] || []).filter(
    (o) =>
      (o.market || "NCR") === (kitchen.marketName || "NCR") &&
      (o.region || "ncr") === (kitchen.region || "ncr"),
  );
  if (personal?.length) return personal;
  if (need.name === "Sibuyas") return [example(1, 5, "1 sibuyas")];
  if (need.name === "Kalamansi") return [example(3, 5, "3 kalamansi")];
  if (need.name === "Bawang") return [tingi(1, 7, "1 ulo")];
  if (need.name === "Luya") return [tingi(1, 5, "1 piraso")];
  const regional = !!kitchen.region && kitchen.region !== "ncr";
  const source = marketOfferSource(kitchen.region);
  if (Object.hasOwn(shopSukiOffers, need.name))
    return groceryOffers(need.name, market, source, date, regional ? regionalSource : undefined);
  if (otherOffers[need.name]) return otherOffers[need.name];
  const rate = need.daKey ? market[need.daKey] : undefined;
  if (rate && rate > 0) {
    // A modelled cut for loose weighed food. A household's verified minimum replaces it.
    const size =
      need.unit === "g"
        ? need.section === "Karne" || need.section === "Isda" || need.section === "Bigas"
          ? 250
          : 50
        : 1;
    return [
      {
        ...quoted(
          size,
          (rate * size) / (need.unit === "g" ? 1000 : 1),
          source,
          date,
          need.unit === "g" ? "Tantiyang kuha sa timbang" : "Bawat piraso",
        ),
        ...(regional ? { url: regionalSource } : {}),
        perKg: need.unit === "g" ? rate : undefined,
      },
    ];
  }
  if (need.fallback && !(regional && need.daKey)) {
    const size = need.unit === "g" ? 250 : 1;
    const price =
      need.name === "Bagoong alamang"
        ? need.fallback / 2
        : need.fallback * (need.unit === "g" ? size / 1000 : size);
    return [tingi(size, price, showQty(size, need.unit))];
  }
  return [];
}

export function costBasket(
  recipe: Recipe,
  multiplier: number,
  kitchen: Kitchen,
  market: PriceMap,
  date: string,
  extras: string[] = [],
  cookingDay = "",
  side?: SideId,
): Basket {
  const personal = !!kitchen.personalRecipes?.[recipe.id];
  const swap = personal ? undefined : recipeSwap(recipe.id, kitchen.swaps?.[recipe.id]);
  const additions = extraIngredientOptions(recipe, kitchen).filter(need => extras.includes(need.name));
  const needs = personal || additions.length
    ? scalePortion([...recipePortion(recipe, kitchen, extras), ...additions], multiplier, side, kitchen.riceGrams)
    : needsFor(recipe, multiplier, extras, kitchen.mixAnnatto, swap?.id, side, kitchen.riceGrams);
  const rows = needs.map((need) => {
    const stock = usableStock(kitchen.stock[need.name], cookingDay);
    const owned = Math.min(
      need.qty,
      stock?.enough && stock.enough >= multiplier ? need.qty : stock?.qty || 0,
    );
    const shortage = roundQty(need.qty - owned);
    const purchase = shortage
      ? cheapestPurchase(shortage, offersFor(need, kitchen, market, date))
      : { cents: 0, buy: 0, purchases: [] };
    return {
      ...need,
      owned,
      shortage,
      buy: purchase?.buy || 0,
      cents: purchase?.cents ?? null,
      purchases: purchase?.purchases || [],
    };
  });
  return {
    ...(personal ? { personal: true } : {}),
    ...(swap ? { swapId: swap.id } : {}),
    ...(side ? { side } : {}),
    ...(kitchen.region && kitchen.region !== "ncr" ? { region: kitchen.region } : {}),
    recipeId: recipe.id,
    name: recipe.name,
    multiplier,
    rows,
    cents: rows.some((r) => r.cents === null) ? null : rows.reduce((sum, r) => sum + r.cents!, 0),
  };
}
