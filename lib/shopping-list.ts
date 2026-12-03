import { cheapestPurchase, kitchenIngredients, offersFor, roundQty, showQty, type Basket, type Kitchen, type Need } from "./basket.ts";
import { amountBought, beginTrip, tripKey, type Household, type Trip } from "./household.ts";
import type { PriceMap } from "./recipes.ts";

export type CartGroup = {
  key: string;
  name: string;
  groceryDay?: string;
  items: { name: string; quantity: string; cents: number | null }[];
};

export function recipeCartState(basket: Basket, trip?: Trip) {
  // A paid receipt keeps the quantities that were actually taken to market.
  const locked = !!trip && (trip.cooked || Object.keys(trip.paid).length > 0);
  const source = locked ? trip.basket : basket;
  const rows = trip?.cooked ? [] : source.rows.filter(row => row.shortage > (trip ? amountBought(trip, row.name) : 0));
  const missing = rows.filter(row => !trip?.inBag?.includes(row.name));
  const changed = !!trip?.inBag?.length && !locked && (
    basket.rows.length !== trip.basket.rows.length || basket.rows.some((row, index) => {
      const saved = trip.basket.rows[index];
      return row.name !== saved.name || row.unit !== saved.unit || row.shortage !== saved.shortage ||
        row.buy !== saved.buy || row.cents !== saved.cents;
    })
  );
  return { rows, missing, changed, priced: source.cents !== null };
}

export function addRecipeToCart(home: Household, day: string, basket: Basket, priceDate: string): Household {
  const key = tripKey(day, basket.recipeId);
  const { missing, changed, priced } = recipeCartState(basket, home.trips[key]);
  if (!priced || (!missing.length && !changed)) return home;
  const next = beginTrip(home, day, basket, priceDate);
  const trip = next.trips[key];
  const inBag = Array.from(new Set([...(trip.inBag ?? []), ...missing.map(row => row.name)]));
  return { ...next, trips: { ...next.trips, [key]: { ...trip, inBag } } };
}

export function shoppingItems(trip: Trip) {
  return trip.basket.rows.filter((row) => row.shortage > 0).map((row) => {
    const bought = amountBought(trip, row.name);
    const left = trip.cooked ? 0 : roundQty(Math.max(0, row.shortage - bought));
    const next = left ? cheapestPurchase(left, row.purchases.map((p) => p.offer)) : null;
    return { row, bought, left, next };
  });
}

export type ShoppingItem = ReturnType<typeof shoppingItems>[number];

export function cartGroup(key: string, trip: Trip, shopping: ShoppingItem[]): CartGroup {
  const items = shopping
    .filter(({ row, left }) => left > 0 && trip.inBag?.includes(row.name))
    .map(({ row, left, next }) => ({
      name: row.name,
      quantity: showQty(next?.buy ?? left, row.unit, "en").replace(/ (kg|g|ml|l)$/i, "$1"),
      cents: next?.cents ?? null,
    }));
  return { key, name: trip.basket.name, items };
}

// A saved receipt can outlive its cart. Only outstanding items the shopper added select a dish.
export function shoppingDishes(home: Household, day: string) {
  return Object.entries(home.trips)
    .filter(([, trip]) => trip.day === day && !trip.cooked && trip.inBag?.length)
    .map(([key, trip]) => {
      const items = shoppingItems(trip);
      return { key, trip, items, cart: cartGroup(key, trip, items) };
    })
    .filter(dish => dish.cart.items.length > 0);
}

export function groceryItem(need: Need, kitchen: Kitchen, prices: PriceMap, date: string) {
  const offers = offersFor(need, kitchen, prices, date);
  // For loose weighed food, offer a practical 250 g portion. Packaged goods use an actual retail lot.
  const sizes = offers.map(offer => offer.perKg && need.unit === "g" ? Math.max(250, offer.size) : offer.size);
  const amount = sizes.length ? Math.min(...sizes) : need.unit === "g" || need.unit === "ml" ? 250 : 1;
  const quote = cheapestPurchase(amount, offers);
  return { name: need.name, quantity: showQty(quote?.buy ?? amount, need.unit, "en"), cents: quote?.cents ?? null };
}

export function groceryCartGroup(home: Household, day: string, prices: PriceMap, date: string): CartGroup {
  const catalog = kitchenIngredients(home);
  const items = (home.groceryCart[day] ?? []).flatMap(name => {
    const need = catalog.get(name);
    return need ? [groceryItem(need, home, prices, date)] : [];
  });
  return { key: "groceries/" + day, name: "Individual groceries", groceryDay: day, items };
}

export function setGroceryInCart(home: Household, day: string, name: string, checked: boolean): Household {
  const names = home.groceryCart[day] ?? [];
  if (!kitchenIngredients(home).has(name) || names.includes(name) === checked) return home;
  const groceryCart = { ...home.groceryCart };
  const next = checked ? [...names, name] : names.filter(item => item !== name);
  if (next.length) groceryCart[day] = next;
  else delete groceryCart[day];
  return { ...home, groceryCart };
}
