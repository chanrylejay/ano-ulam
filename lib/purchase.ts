import type { Region } from "./regions.ts";

export type Offer = {
  size: number;
  price: number;
  source: string;
  date: string;
  label?: string;
  retailer?: string;
  market?: string;
  region?: Region;
  url?: string;
  perKg?: number;
};
export type Purchase = { offer: Offer; count: number };
export const roundQty = (n: number) => Math.round(n * 1000) / 1000;

// Search combinations of real lots. Rank on checkout cash, then least excess.
// The optimistic unit-price bound skips branches that cannot beat the current basket.
function cheapestAtOneStore(shortage: number, choices: Offer[]) {
  const offers = choices
    .filter((o) => Number.isFinite(o.size) && o.size > 0 && Number.isFinite(o.price) && o.price > 0)
    .slice()
    .sort((a, b) => a.price / a.size - b.price / b.size || b.size - a.size);
  if (!offers.length) return null;
  let best: { cents: number; buy: number; purchases: Purchase[] } | null = null;
  const selected: Purchase[] = [];
  function search(index: number, remaining: number, qty: number, cash: number) {
    if (remaining <= 0.000001) {
      const cents = Math.round((cash + Number.EPSILON) * 100);
      if (!best || cents < best.cents || (cents === best.cents && qty < best.buy))
        best = { cents, buy: roundQty(qty), purchases: selected.slice() };
      return;
    }
    const o = offers[index];
    if (!o || (best && Math.round((cash + (remaining * o.price) / o.size) * 100) > best.cents)) return;
    const max = Math.ceil(roundQty(remaining) / o.size - 1e-9);
    const min = index === offers.length - 1 ? max : 0;
    for (let n = max; n >= min; n--) {
      if (n) selected.push({ offer: o, count: n });
      search(index + 1, roundQty(remaining - n * o.size), qty + n * o.size, cash + n * o.price);
      if (n) selected.pop();
      if (
        best &&
        best.buy <= shortage + 1e-6 &&
        best.cents <= Math.round((cash + (remaining * o.price) / o.size) * 100)
      )
        break;
    }
  }
  search(0, shortage, 0, 0);
  return best as { cents: number; buy: number; purchases: Purchase[] } | null;
}

export function cheapestPurchase(shortage: number, choices: Offer[]) {
  if (choices.every((offer) => offer.retailer === choices[0]?.retailer)) return cheapestAtOneStore(shortage, choices);
  // A posted DA market quote and a supermarket listing are independent ways to buy an ingredient.
  const stores = new Map<string | undefined, Offer[]>();
  for (const offer of choices) {
    const group = stores.get(offer.retailer);
    if (group) group.push(offer);
    else stores.set(offer.retailer, [offer]);
  }
  let best: ReturnType<typeof cheapestAtOneStore> = null;
  for (const group of Array.from(stores.values())) {
    const quote = cheapestAtOneStore(shortage, group);
    if (quote && (!best || quote.cents < best.cents || (quote.cents === best.cents && quote.buy < best.buy))) best = quote;
  }
  return best;
}
