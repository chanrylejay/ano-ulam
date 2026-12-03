import {
  cheapestPurchase,
  ingredients,
  offersFor,
  type Basket,
  type BasketRow,
  type Need,
} from "./basket.ts";
import type { Household } from "./household.ts";
import type { PriceMap } from "./recipes.ts";
import { buildHouseholdMarket } from "./market-summary.ts";
import type { DARecord } from "./da-parser.ts";

const aliases: Record<string, string> = {
  Sibuyas: "onion onions",
  Bawang: "garlic",
  Kamatis: "tomato tomatoes",
  Kalamansi: "calamansi kalamunding",
  Talong: "eggplant aubergine",
  Itlog: "egg eggs",
  Pechay: "bok choy pak choi",
  Repolyo: "cabbage",
  Sayote: "chayote",
  Patatas: "potato potatoes",
  Kalabasa: "squash pumpkin",
  Luya: "ginger",
  Mantika: "cooking oil",
  Asin: "salt",
  Paminta: "ground pepper",
  "Pamintang buo": "peppercorn",
  Toyo: "soy sauce",
  Patis: "fish sauce",
  Suka: "vinegar",
  Bigas: "rice",
  Gata: "coconut milk",
  Chicken: "manok paa hita",
  "Chicken Breast": "dibdib ng manok",
  "Chicken Wings": "pakpak ng manok",
  Pork: "baboy kasim",
  "Ground Pork": "giniling na baboy",
  Liempo: "pork belly",
  Beef: "baka brisket",
  Ampalaya: "bitter melon bitter gourd",
  Sitaw: "string beans yardlong beans",
  Kangkong: "water spinach",
  Malunggay: "moringa",
  Gabi: "taro",
  Upo: "bottle gourd",
  Bangus: "milkfish",
  Galunggong: "round scad",
  Tamban: "sardine",
  Asukal: "sugar",
  "Berdeng papaya": "green unripe papaya",
  Mais: "corn",
  Flour: "harina",
};
export function matchesIngredient(need: Need, query: string) {
  const value = [need.name, aliases[need.name], need.daKey].filter(Boolean).join(" ").toLocaleLowerCase();
  return query
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .every((word) => value.includes(word));
}

// One household may choose any ONE of the listed dishes after making this purchase.
export function onePurchaseChoices(eligible: Basket[]) {
  const byIngredient = new Map<string, { basket: Basket; row: BasketRow }[]>();
  for (const basket of eligible) {
    const missing = basket.rows.filter((r) => r.shortage > 0);
    if (basket.cents === null || missing.length !== 1 || !missing[0].purchases.length) continue;
    const row = missing[0],
      entries = byIngredient.get(row.name) || [];
    entries.push({ basket, row });
    byIngredient.set(row.name, entries);
  }
  const choices = [];
  for (const entries of Array.from(byIngredient.values())) {
    const seen = new Set<string>();
    for (const { row } of entries
      .slice()
      .sort((a, b) => a.row.cents! - b.row.cents! || b.row.buy - a.row.buy)) {
      const dishes = entries.filter((e) => e.row.shortage <= row.buy).map((e) => e.basket);
      const key = dishes
        .map((b) => b.recipeId)
        .sort()
        .join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      choices.push({ row, dishes });
    }
  }
  return choices.sort(
    (a, b) =>
      a.row.cents! - b.row.cents! ||
      b.dishes.length - a.dishes.length ||
      a.row.name.localeCompare(b.row.name),
  );
}
export function targetPrice(home: Household, need: Need, prices: PriceMap, date: string) {
  const target = home.targets[need.name];
  if (!target || target.region !== home.region || target.market !== home.marketName) return null;
  const purchase = cheapestPurchase(target.qty, offersFor(need, home, prices, date));
  return { target, purchase, met: !!purchase && purchase.cents <= target.cents };
}
export function ingredientLinksForRecord(record: DARecord, currentMarket?: PriceMap) {
  const keys = buildHouseholdMarket([record]);
  const matched = new Set(
    Object.keys(keys).filter((key) => !currentMarket || currentMarket[key] === keys[key]),
  );
  // These names explicitly identify different varieties even when their prices tie.
  if (/pechay.*baguio|baguio.*pechay/i.test(record.name)) matched.delete("Native Pechay");
  return Array.from(ingredients.values())
    .filter(
      (i) =>
        (i.daKey && matched.has(i.daKey)) ||
        (i.name === "Mantika" &&
          (matched.has("Cooking Oil (Palm) 1 L") || matched.has("Cooking Oil (Palm) 350 ml"))),
    )
    .map((i) => i.name);
}
