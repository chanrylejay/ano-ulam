import { packaged, palmOilBottles } from "./grocery-units.ts";
import { cheapestPurchase, type Offer } from "./purchase.ts";
import { shopSukiDate, shopSukiPacks } from "./shopsuki-snapshot.ts";

export function isShopSukiOffer(offer: Offer) {
  return !offer.market && /^ShopSuki\b/i.test(offer.retailer || offer.source);
}

export const shopSukiOffers: Record<string, Offer[]> = Object.fromEntries(
  Object.entries(shopSukiPacks).map(([name, packs]) => [
    name, packs.map((pack) => ({ ...pack, source: "ShopSuki (General Santos)", retailer: "ShopSuki (General Santos)", date: shopSukiDate })),
  ]),
);

const wrapperOffer: Offer = {
  size: 20, price: 54.25, source: "Daily Supermarket", retailer: "Daily Supermarket",
  date: "2026-11-26", label: "Marby Small, 20 piraso", url: "https://www.daily.com.ph/categories/cat/3330-lumpia-food-wrapper.html",
};

export function groceryOffers(name: string, market: Record<string, number> = {}, source = "DA Bantay Presyo", date = "", url?: string) {
  const retail = shopSukiOffers[name] ?? [];
  if (name === "Lumpia wrapper") return [...retail, wrapperOffer];
  if (name !== "Mantika") return retail;
  const bottles = palmOilBottles.filter((b) => market[b.key] > 0).map((b) => ({
    size: b.ml, price: market[b.key], label: b.label, source, date, url,
  }));
  return [...retail, ...bottles];
}

// Older single-price views use the same checkout calculation for a base recipe.
export function groceryQuote(name: string, amount: number, market?: Record<string, number>) {
  const purchase = cheapestPurchase(amount, groceryOffers(name, market));
  if (!purchase) return undefined;
  return {
    title: purchase.purchases.map(({ offer, count }) =>
      (count > 1 ? count + " × " : "") + offer.label).join(" + "),
    price: purchase.cents / 100,
    source: purchase.purchases[0]?.offer.source,
  };
}

export const baseRecipePacks = Object.fromEntries(
  Object.entries(packaged).map(([name, [amount]]) => [name, groceryQuote(name, amount)]),
);
