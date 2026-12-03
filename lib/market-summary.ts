import { buildPriceMap, resolvePrice, type DARecord } from "./da-parser.ts";
import { RECIPE_DA_KEYS, type PriceMap } from "./recipes.ts";
import { regions, type Region } from "./regions.ts";
import { palmOilBottles } from "./grocery-units.ts";

export type MarketReport = { date: string; prices: PriceMap; region?: Region; printedDate?: string; url?: string };

export function marketOfferSource(region: Region = "ncr") {
  return "DA Bantay Presyo · " + regions[region] + (region === "ncr" ? "" : " (AnoMura)");
}

export { palmOilBottles } from "./grocery-units.ts";

export function buildHouseholdMarket(rows: DARecord[]): PriceMap {
  const prices = buildPriceMap([...RECIPE_DA_KEYS, "Regular Milled"], rows);
  for (const bottle of palmOilBottles) {
    const sameSize = rows.filter((r) => bottle.pattern.test([r.name, r.specification].join(" ")));
    const price = resolvePrice("Cooking Oil (Palm)", sameSize);
    if (price !== undefined) prices[bottle.key] = price;
  }
  return prices;
}

export const marketStaples = [
  { key: "Pork Belly (Liempo)", name: "Baboy", description: "Liempo", unit: "kg" },
  { key: "Chicken Leg Quarter", name: "Manok", description: "Chicken leg quarter", unit: "kg" },
  { key: "Beef Brisket", name: "Beef", description: "Beef brisket", unit: "kg" },
  { key: "Eggplant", name: "Talong", description: "Talong", unit: "kg" },
  { key: "Chicken Egg (White Medium)", name: "Itlog", description: "Katamtamang puting itlog", unit: "pc" },
  { key: "Regular Milled", name: "Bigas", description: "Regular milled rice", unit: "kg" },
];

export const marketStapleKeys = marketStaples.map((staple) => staple.key);

export function pricedStaples(prices: PriceMap) {
  return marketStaples.map((s) => ({
    ...s,
    price: Number.isFinite(prices[s.key]) && prices[s.key] > 0 ? prices[s.key] : null,
  }));
}
