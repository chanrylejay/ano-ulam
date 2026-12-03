import { baseRecipePacks } from "./shopsuki.ts";
import { groceryRules, matchesFood } from "../scripts/shopsuki-matches.mjs";

export type PriceSource = "shopsuki" | "palengke";
export interface GroceryItem {
  name: string;
  source: PriceSource;
  perDish: string;
  pack?: { title: string; price: number };
  reason?: string;
}

const perDish: Record<string, string> = {
  Gata: "1 pack", "Tomato sauce": "1 pack", "Sinigang mix": "1 pack", "Liver spread": "1 can",
  "Grated cheese": "1 pack", "Peanut butter": "1 jar", "Elbow macaroni": "1 pack", "Evaporated milk": "1 can",
};

// Packaged recipe costs are drawn from the same dated offers as the shopping list.
// Fresh produce and owner-specified tingi purchases keep their own market basis.
export const GROCERY_ITEMS: GroceryItem[] = [
  ...Object.entries(perDish).map(([name, amount]) => ({
    name, source: "shopsuki" as const, perDish: amount, pack: baseRecipePacks[name],
  })),
  // ── Tingi and fresh: Chan's price stands ─────────────────
  {
    name: "Bagoong alamang",
    source: "palengke",
    perDish: "1/2 pack",
    reason: "Chan: tingi palengke item, bought by the scoop, not by the branded jar",
  },
  {
    name: "Hotdog",
    source: "palengke",
    perDish: "2 pcs",
    reason: "Chan: tingi palengke item, bought by the piece, not by the 250g pack",
  },
  {
    name: "Okra",
    source: "palengke",
    perDish: "1 tali",
    reason: "sold by the tali; no online seller lists a tali",
  },
  {
    name: "Kangkong",
    source: "palengke",
    perDish: "1 tali",
    reason: "sold by the tali; no online seller lists a tali",
  },
  {
    name: "Malunggay",
    source: "palengke",
    perDish: "1 tali",
    reason: "sold by the tali; no online seller lists a tali",
  },
  {
    name: "Upo",
    source: "palengke",
    perDish: "1 pc",
    reason: "sold whole by the piece; no online listing",
  },
  {
    name: "Mais",
    source: "palengke",
    perDish: "1 pc on the cob",
    reason: "ShopSuki carries canned kernels only, which is a different ingredient",
  },
  {
    name: "Gabi",
    source: "palengke",
    perDish: "1/4 kg",
    reason: "ShopSuki lists 'Gabi Violet' at P37.20 with no weight given",
  },
  {
    name: "Atay ng baboy",
    source: "palengke",
    perDish: "1/4 kg",
    reason: "ShopSuki lists 'Pork Liver' at P118.10 with no weight given",
  },
];

export const GROCERY_PRICE: Record<string, number> = Object.fromEntries(
  GROCERY_ITEMS.filter((i) => i.pack).map((i) => [i.name, i.pack!.price]),
);

export interface CatalogueProduct {
  title: string;
  type: string;
  price: number;
  available?: boolean;
}

// Historical catalogue audits may lack stock flags. Current app snapshots require confirmed stock.
export function candidatesFor(item: GroceryItem, catalogue: CatalogueProduct[]) {
  const spec = groceryRules[item.name as keyof typeof groceryRules];
  if (!spec || item.source !== "shopsuki") return [];
  return catalogue.filter((p) => p.available !== false && matchesFood(spec, p)).sort((a, b) => a.price - b.price);
}
