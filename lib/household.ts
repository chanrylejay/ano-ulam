import { isRegion, type Region } from "./regions.ts";
import { recipeSwap, isSide, type SideId } from "./recipe-options.ts";
import { RECIPES } from "./recipes.ts";
import {
  ingredients,
  ingredientUnits,
  kitchenIngredients,
  roundQty,
  usableStock,
  type Basket,
  type Kitchen,
  type Need,
  type PersonalIngredient,
  type Stock,
  type Offer,
} from "./basket.ts";
import { bandByKey } from "./servings.ts";
import { fridgeDropsFor, type FridgeDrop } from "./fridge-drops.ts";
import { effectiveAvoided, readAvoidPreferences, type AvoidPreferences } from "./avoid-preferences.ts";

export const HOUSEHOLD_KEY = "anoulam.household.v2";
const DAILY_MENU_SIZE = 8;
export type Day = {
  featured: string[];
  cooked: string[];
  selection?: { id: string };
  menu?: string[];
  openingStock?: Kitchen["stock"];
};
export type Trip = {
  day: string;
  basket: Basket;
  date: string;
  paid: Record<string, number>;
  purchased?: Record<string, number>;
  inBag?: string[];
  savedQuotes?: Record<string, Offer>;
  cooked: boolean;
};
export type Household = Kitchen & {
  fridgeDrops: FridgeDrop[];
  region: Region;
  swaps: Record<string, string>;
  personalRecipes: Record<string, PersonalIngredient[]>;
  optionalIngredients: Record<string, PersonalIngredient[]>;
  customIngredients: Record<string, string>;
  avoided: string[];
  avoidPreferences?: AvoidPreferences;
  targets: Record<string, { qty: number; cents: number; market: string; region: Region }>;
  planChoices: Record<string, string>;
  planSides: Record<string, SideId>;
  band: string;
  marketName: string;
  riceGrams: number;
  mixAnnatto: boolean;
  quoteHistory: Record<string, Offer[]>;
  cap: number | null;
  extras: Record<string, string[]>;
  favorites: string[];
  watched: string[];
  days: Record<string, Day>;
  trips: Record<string, Trip>;
  groceryCart: Record<string, string[]>;
  active: string | null;
};
export const emptyHome = (): Household => ({
  region: "ncr",
  swaps: {},
  personalRecipes: {},
  optionalIngredients: {},
  customIngredients: {},
  avoided: [],
  targets: {},
  planChoices: {},
  planSides: {},
  stock: {},
  fridgeDrops: [],
  offers: {},
  marketName: "NCR",
  riceGrams: 0,
  mixAnnatto: false,
  quoteHistory: {},
  band: "1-3",
  cap: null,
  extras: {},
  favorites: [],
  watched: [],
  days: {},
  trips: {},
  groceryCart: {},
  active: null,
});
const knownRecipes = new Set(RECIPES.map((r) => r.id));
const catalogNames = new Set(Array.from(ingredients.keys(), (name) => name.toLocaleLowerCase("fil")));
const blankDay = (): Day => ({ featured: [], cooked: [] });
const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
export function manilaDay(time = new Date()) {
  return new Date(time.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
export function dateAfter(day: string, days: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + days * 86400000).toISOString().slice(0, 10);
}
export function previousDates(day: string, count: number) {
  return Array.from({ length: count }, (_, i) => dateAfter(day, -(i + 1)));
}
// Each dish returns seven Manila dates after its most recent suggestion or cooking.
export function rotationReturns(home: Household, today: string) {
  const returns = new Map<string, string>();
  for (const day of [today, ...previousDates(today, 6)]) {
    const entry = home.days[day];
    if (!entry) continue;
    for (const id of [...entry.featured, ...entry.cooked]) {
      if (!returns.has(id)) returns.set(id, dateAfter(day, 7));
    }
  }
  return returns;
}
export function recentIds(home: Household, today: string) {
  const ids = new Set<string>();
  for (const date of previousDates(today, 6)) {
    const d = home.days[date];
    if (d) for (const id of [...d.featured, ...d.cooked]) ids.add(id);
  }
  return ids;
}
export function compareBaskets(a: Basket, b: Basket) {
  return (
    (a.cents ?? Infinity) - (b.cents ?? Infinity) ||
    a.name.localeCompare(b.name, "fil") ||
    a.recipeId.localeCompare(b.recipeId)
  );
}
export function expiringRows(basket: Basket, home: Household, today: string) {
  const end = Date.parse(today) + 2 * 86400000;
  return basket.rows.filter((row) => {
    const stock = home.stock[row.name];
    return (
      row.owned > 0 &&
      stock?.useBy &&
      stock.useBy >= today &&
      Date.parse(stock.useBy) <= end &&
      (stock.datedQty === undefined || stock.datedQty > 0)
    );
  });
}
export function dailyChoice(baskets: Basket[], home: Household, today: string) {
  const blocked = recentIds(home, today);
  const ranked = baskets
    .filter(
      (b) =>
        b.cents !== null && !blocked.has(b.recipeId) && !b.rows.some((r) => home.avoided.includes(r.name)),
    )
    .sort(
      (a, b) =>
        a.cents! - b.cents! ||
        expiringRows(b, home, today).length - expiringRows(a, home, today).length ||
        compareBaskets(a, b),
    );
  const eligible = ranked.filter((b) => home.cap === null || b.cents! <= home.cap);
  // Keep today's chosen recipe while it is eligible, even when its shopping total changes.
  const selectedId = home.days[today]?.selection?.id;
  const pick = eligible.find((b) => b.recipeId === selectedId) ?? eligible[0];
  const stop = pick ? undefined : noEligibleDish(baskets, ranked[0], blocked, home, today);
  return { ranked, eligible, pick, blocked, stop };
}

// Freeze the dish IDs for the Manila date. Always use today's live baskets for quantities and prices.
export function dailyMenu(baskets: Basket[], home: Household, today: string) {
  const choice = dailyChoice(baskets, home, today);
  const day = home.days[today];
  let menu: Basket[];
  if (day?.menu?.length) {
    const byId = new Map(baskets.map((basket) => [basket.recipeId, basket]));
    menu = day.menu.flatMap((id) => {
      const basket = byId.get(id);
      return basket && !basket.rows.some((row) => home.avoided.includes(row.name)) ? [basket] : [];
    });
  } else {
    menu = choice.eligible;
  }
  const selected = menu.find((basket) => basket.recipeId === day?.selection?.id);
  if (selected && selected !== menu[0])
    menu = [selected, ...menu.filter((basket) => basket !== selected)];
  menu = menu.slice(0, DAILY_MENU_SIZE);
  const stop: SelectionStop | undefined = menu.length ? undefined
    : day?.menu?.length ? { kind: "preferences" } : choice.stop;
  return { ...choice, menu, pick: menu.at(0), stop };
}

// The fridge can be edited before the first market request completes, including in another tab.
export function keepOpeningStock(previous: Household, next: Household, today: string): Household {
  const day = next.days[today] ?? blankDay();
  if (previous.stock === next.stock || day.menu?.length || day.openingStock || day.cooked.length) return next;
  return { ...next, days: { ...next.days, [today]: { ...day, openingStock: previous.stock } } };
}

export function recordDailyMenu(home: Household, today: string, price: (kitchen: Household) => Basket[]): Household {
  const day = home.days[today] ?? blankDay();
  if (day.menu?.length || day.cooked.length) return home;
  const { openingStock, ...history } = day;
  const initial = openingStock ? { ...home, stock: openingStock } : home;
  let dishes = dailyMenu(price(initial), initial, today).menu;
  if (!dishes.length && openingStock) dishes = dailyMenu(price(home), home, today).menu;
  if (!dishes.length && !openingStock) return home;
  const entry = dishes.length ? { ...history, menu: dishes.map((basket) => basket.recipeId) } : history;
  return { ...home, days: { ...home.days, [today]: entry } };
}

type SelectionStop =
  | { kind: "budget"; short: number }
  | { kind: "rotation"; available: string }
  | { kind: "price"; ingredient: string }
  | { kind: "preferences" };

function noEligibleDish(
  baskets: Basket[],
  cheapest: Basket | undefined,
  blocked: Set<string>,
  home: Household,
  today: string,
): SelectionStop {
  if (cheapest?.cents != null && home.cap !== null)
    return { kind: "budget", short: cheapest.cents - home.cap };
  const allowed = baskets.filter((b) => !b.rows.some((r) => home.avoided.includes(r.name)));
  const priced = allowed.filter((b) => b.cents !== null);
  if (priced.length) {
    const dates = rotationReturns(home, today);
    const next = priced
      .map((b) => dates.get(b.recipeId))
      .filter((d): d is string => !!d)
      .sort()[0];
    if (next) return { kind: "rotation", available: next };
  }
  const unknown = allowed.find((b) => !blocked.has(b.recipeId))?.rows.find((r) => r.cents === null);
  return unknown ? { kind: "price", ingredient: unknown.name } : { kind: "preferences" };
}
export function recordPick(
  h: Household,
  day: string,
  id: string,
  intent: "suggested" | "chosen" = "suggested",
): Household {
  const d = h.days[day] || blankDay();
  const choosing = intent === "chosen";
  if (d.featured.includes(id) && (!choosing || d.selection?.id === id)) return h;
  const updated = { ...d, featured: add(d.featured, id) };
  if (choosing) updated.selection = { id };
  return { ...h, days: { ...h.days, [day]: updated } };
}
export const tripKey = (day: string, id: string) => day + "/" + id;
export function beginTrip(h: Household, day: string, b: Basket, date: string): Household {
  // Only dailyChoice applies rotation. A cook can deliberately open a recent recipe from the catalog.
  const key = tripKey(day, b.recipeId),
    old = h.trips[key];
  if (b.cents === null)
    return old && (old.cooked || Object.keys(old.paid).length > 0) ? { ...h, active: key } : h;
  // Preserve a confirmed purchase when the same recipe is opened again.
  const trip =
    old && (old.cooked || Object.keys(old.paid).length > 0)
      ? old
      : {
          day,
          basket: b,
          date,
          paid: {},
          cooked: false,
          inBag: old?.inBag?.filter((name) => b.rows.some((row) => row.name === name && row.shortage > 0)),
        };
  return { ...h, active: key, trips: { ...h.trips, [key]: trip } };
}
export function amountBought(trip: Trip, name: string) {
  return (
    trip.purchased?.[name] ??
    (trip.paid[name] !== undefined ? trip.basket.rows.find((r) => r.name === name)?.buy || 0 : 0)
  );
}
export function markInBag(h: Household, key: string, name: string, checked: boolean): Household {
  const trip = h.trips[key];
  const row = trip?.basket.rows.find((r) => r.name === name);
  if (!row || trip.cooked || amountBought(trip, name) >= row.shortage) return h;
  const names = trip.inBag || [];
  const inBag = checked ? add(names, name) : names.filter((item) => item !== name);
  return { ...h, trips: { ...h.trips, [key]: { ...trip, inBag } } };
}
export function saveOffer(
  h: Household,
  name: string,
  size: number,
  price: number,
  source: string,
  date: string,
): Household {
  const offer: Offer = { size, price, source, date, market: h.marketName, region: h.region };
  if (!(ingredients.has(name) || Object.hasOwn(h.customIngredients, name)) || !isOffer(offer)) return h;
  const all = h.offers[name] || [];
  const sameMarket = (o: Offer) => (o.market || "NCR") === h.marketName && (o.region || "ncr") === h.region;
  const other = all.filter((o) => !sameMarket(o));
  const local = all.filter((o) => sameMarket(o) && (o.size !== size || o.source !== source));
  return {
    ...h,
    offers: { ...h.offers, [name]: [...other, ...[...local, offer].slice(-4)] },
    quoteHistory: { ...h.quoteHistory, [name]: [...(h.quoteHistory[name] || []), offer].slice(-40) },
  };
}

export function buyRow(
  h: Household,
  key: string,
  name: string,
  actualCents: number,
  actualQty?: number,
  expectedBought = 0,
  day?: string,
  savePrice = false,
): Household {
  const trip = h.trips[key],
    row = trip?.basket.rows.find((r) => r.name === name);
  if (!row || !row.buy || trip.cooked || !Number.isSafeInteger(actualCents) || actualCents < 0) return h;
  const bought = amountBought(trip, name),
    qty = actualQty ?? row.buy;
  if (bought !== expectedBought || bought >= row.shortage || !Number.isFinite(qty) || qty <= 0) return h;
  const old = usableStock(h.stock[name], day || trip.day);
  const updated =
    savePrice && actualCents > 0 ? saveOffer(h, name, qty, actualCents / 100, "Suki ko", day || trip.day) : h;
  return {
    ...updated,
    stock: {
      ...h.stock,
      [name]: {
        ...old,
        datedQty: old?.useBy ? (old.datedQty ?? old.qty) : undefined,
        qty: roundQty((old?.qty || 0) + qty),
      },
    },
    trips: {
      ...h.trips,
      [key]: {
        ...trip,
        paid: { ...trip.paid, [name]: (trip.paid[name] || 0) + actualCents },
        purchased: { ...trip.purchased, [name]: roundQty(qty + bought) },
        ...(updated !== h
          ? {
              savedQuotes: {
                ...trip.savedQuotes,
                [name]: updated.quoteHistory[name][updated.quoteHistory[name].length - 1],
              },
            }
          : {}),
      },
    },
  };
}
// Editing stock on a recipe records the total at home. Keep only the already
// dated portion under its old use-by date when the cook increases the total.
export function setRecipeStock(
  h: Household,
  name: string,
  amount: number,
  day: string,
  atLeast = false,
): Household {
  if (!Number.isFinite(amount) || amount < 0) return h;
  const prior = usableStock(h.stock[name], day);
  // Reconfirming enough should keep the original checklist and expiry information.
  if (atLeast && prior && prior === h.stock[name] && prior.qty >= amount) return h;
  const stock = { ...h.stock };
  const qty = roundQty(atLeast ? Math.max(prior?.qty || 0, amount) : amount);
  if (qty > 0) {
    const datedQty = prior?.useBy ? Math.min(qty, prior.datedQty ?? prior.qty) : 0;
    stock[name] = { qty, ...(datedQty > 0 ? { useBy: prior?.useBy, datedQty } : {}) };
  } else delete stock[name];
  return { ...h, stock };
}

// Unchecking releases only the quantity this checklist added, even after a reload.
export function setChecklistStock(h: Household, row: Need, day: string, checked: boolean): Household {
  if (!Number.isFinite(row.qty) || row.qty <= 0) return h;
  const prior = usableStock(h.stock[row.name], day);
  const qty = prior?.qty ?? 0;
  const added = prior?.checklistQty ?? 0;
  if ((checked && qty >= row.qty) || (!checked && !added)) return h;
  const target = checked ? row.qty : roundQty(qty - added);
  const next = setRecipeStock(h, row.name, target, day);
  if (checked) next.stock[row.name].checklistQty = roundQty(added + target - qty);
  if (prior?.enough) {
    const stock = next.stock[row.name] ?? { qty: 0 };
    next.stock[row.name] = { ...stock, enough: prior.enough };
  }
  return next;
}

export function canCook(trip: Trip, h: Household, day = trip.day) {
  return (
    !trip.cooked &&
    !h.days[day]?.cooked.includes(trip.basket.recipeId) &&
    trip.basket.rows.every((row) => {
      const stock = usableStock(h.stock[row.name], day);
      return !!stock && (stock.qty + 0.00001 >= row.qty || (stock.enough || 0) >= trip.basket.multiplier);
    })
  );
}
export function finishCooking(h: Household, key: string, today: string): Household {
  const trip = h.trips[key];
  if (!trip || !canCook(trip, h, today)) return h;
  const stock = { ...h.stock };
  for (const row of trip.basket.rows) {
    const prior = usableStock(stock[row.name], today);
    const left = roundQty(Math.max(0, (prior?.qty || 0) - row.qty));
    const datedLeft = prior?.useBy ? roundQty(Math.max(0, (prior.datedQty ?? prior.qty) - row.qty)) : 0;
    if (left)
      stock[row.name] = {
        qty: left,
        useBy: datedLeft ? prior?.useBy : undefined,
        datedQty: datedLeft || undefined,
      };
    else delete stock[row.name];
  }
  const d = h.days[today] || blankDay();
  return {
    ...h,
    stock,
    days: { ...h.days, [today]: { ...d, cooked: add(d.cooked, trip.basket.recipeId) } },
    trips: { ...h.trips, [key]: { ...trip, cooked: true } },
  };
}
function isOffer(o: Offer) {
  return (
    o &&
    Number.isFinite(o.size) &&
    o.size >= 0.01 &&
    Number.isFinite(o.price) &&
    o.price >= 0.01 &&
    typeof o.source === "string" &&
    typeof o.date === "string"
  );
}

export type RecipeEditLine = PersonalIngredient & { unit: string; lot?: { size: number; price: number } };

function validIngredientName(name: string) {
  return name.length > 0 && name.length <= 80 && name === name.trim() && !(name in Object.prototype);
}

function validPersonalRecipe(value: unknown, catalog: ReturnType<typeof kitchenIngredients>): value is PersonalIngredient[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((row) => row && catalog.has(row.name) && Number.isFinite(row.qty) && row.qty > 0 && row.qty <= 1000000) &&
    new Set(value.map((row) => row.name)).size === value.length;
}

export function savePersonalRecipe(h: Household, id: string, rows: RecipeEditLine[] | null, day: string): Household | null {
  if (!knownRecipes.has(id)) return null;
  const personalRecipes = { ...h.personalRecipes };
  if (rows === null) {
    delete personalRecipes[id];
    return { ...h, personalRecipes };
  }
  const customIngredients = { ...h.customIngredients };
  const catalog = new Map(kitchenIngredients(h));
  const names = new Set(Array.from(catalog.keys(), (name) => name.toLocaleLowerCase("fil")));
  for (const { name, unit, lot } of rows) {
    if (lot && (!Number.isFinite(lot.price) || lot.price < .01 || !Number.isFinite(lot.size) || lot.size < .01)) return null;
    const known = catalog.get(name);
    if (known) {
      if (unit !== known.unit) return null;
    } else {
      const lower = name.toLocaleLowerCase("fil");
      if (!validIngredientName(name) || names.has(lower) || !ingredientUnits.includes(unit)) return null;
      customIngredients[name] = unit;
      catalog.set(name, { name, unit, qty: 0, section: "Iba pang sangkap" });
      names.add(lower);
    }
  }
  if (!validPersonalRecipe(rows, catalog)) return null;
  personalRecipes[id] = rows.map(({ name, qty }) => ({ name, qty }));
  let next = {
    ...h,
    personalRecipes,
    customIngredients,
    avoided: h.avoidPreferences ? effectiveAvoided(h.avoidPreferences, catalog) : h.avoided,
  };
  for (const { name, lot } of rows) {
    if (lot) next = saveOffer(next, name, lot.size, lot.price, "Suki ko", day);
  }
  return next;
}

function readStock(raw: unknown, catalog: ReturnType<typeof kitchenIngredients>): Kitchen["stock"] {
  const stock: Kitchen["stock"] = {};
  for (const [name, s] of Object.entries(raw || {}) as [string, Stock][]) {
    if (catalog.has(name) && s && Number.isFinite(s.qty) && s.qty >= 0)
      stock[name] = {
        qty: s.qty,
        useBy: typeof s.useBy === "string" ? s.useBy : undefined,
        datedQty: Number.isFinite(s.datedQty) ? Math.min(s.qty, Math.max(0, s.datedQty!)) : undefined,
        enough: s.enough && s.enough >= 1 && s.enough <= 6 ? s.enough : undefined,
        ...(Number.isFinite(s.checklistQty) && s.checklistQty! > 0 && s.checklistQty! <= s.qty
          ? { checklistQty: s.checklistQty } : {}),
      };
  }
  return stock;
}

export function readHome(storage: Pick<Storage, "getItem">): Household {
  const h = emptyHome(),
    raw = storage.getItem(HOUSEHOLD_KEY);
  if (!raw) {
    h.band = bandByKey(storage.getItem("anoulam.servings.v1")).key;
    try {
      const old: unknown = JSON.parse(storage.getItem("anoulam.pantry.v1") || "[]");
      if (Array.isArray(old))
        for (const name of old)
          if (ingredients.has(name)) h.stock[name] = { qty: 0, enough: bandByKey(h.band).multiplier };
    } catch {}
    return h;
  }
  const v = JSON.parse(raw);
  h.band = bandByKey(v?.band).key;
  h.marketName = typeof v?.marketName === "string" && v.marketName.trim() ? v.marketName : "NCR";
  h.region = isRegion(v?.region) ? v.region : "ncr";
  const customNames = new Set<string>();
  for (const [name, unit] of Object.entries(v?.customIngredients || {})) {
    const lower = name.toLocaleLowerCase("fil");
    if (!validIngredientName(name) || catalogNames.has(lower) || customNames.has(lower)) continue;
    if (typeof unit !== "string" || !ingredientUnits.includes(unit)) continue;
    h.customIngredients[name] = unit;
    customNames.add(lower);
  }
  const catalog = kitchenIngredients(h);
  for (const [day, names] of Object.entries(v?.groceryCart || {})) {
    if (/^\d{4}-\d\d-\d\d$/.test(day) && Array.isArray(names)) {
      const valid = names.filter((name): name is string => typeof name === "string" && catalog.has(name));
      if (valid.length) h.groceryCart[day] = Array.from(new Set(valid));
    }
  }
  for (const [id, rows] of Object.entries(v?.personalRecipes || {}))
    if (knownRecipes.has(id) && validPersonalRecipe(rows, catalog))
      h.personalRecipes[id] = rows.map(({ name, qty }) => ({ name, qty }));
  for (const [id, rows] of Object.entries(v?.optionalIngredients || {}))
    if (knownRecipes.has(id) && validPersonalRecipe(rows, catalog))
      h.optionalIngredients[id] = rows.map(({ name, qty }) => ({ name, qty }));
  h.avoided = Array.isArray(v?.avoided)
    ? Array.from(new Set<string>(v.avoided.filter((name: unknown) => typeof name === "string" && catalog.has(name))))
    : [];
  const preferences = readAvoidPreferences(v?.avoidPreferences, h.avoided, catalog);
  if (preferences) {
    h.avoidPreferences = preferences;
    h.avoided = effectiveAvoided(preferences, catalog);
  }
  for (const [id, swap] of Object.entries(v?.swaps || {}))
    if (typeof swap === "string" && recipeSwap(id, swap)) h.swaps[id] = swap;
  for (const [day, id] of Object.entries(v?.planChoices || {}))
    if (/^\d{4}-\d\d-\d\d$/.test(day) && typeof id === "string" && knownRecipes.has(id))
      h.planChoices[day] = id;
  for (const [day, id] of Object.entries(v?.planSides || {}))
    if (/^\d{4}-\d\d-\d\d$/.test(day) && isSide(id)) h.planSides[day] = id;
  for (const [name, t] of Object.entries(v?.targets || {}) as [string, Household["targets"][string]][])
    if (
      catalog.has(name) &&
      t &&
      Number.isFinite(t.qty) &&
      t.qty > 0 &&
      Number.isSafeInteger(t.cents) &&
      t.cents > 0 &&
      typeof t.market === "string" &&
      isRegion(t.region)
    )
      h.targets[name] = t;
  h.mixAnnatto = v?.mixAnnatto === true;
  h.riceGrams = Number.isFinite(v?.riceGrams) && v.riceGrams > 0 && v.riceGrams <= 10000 ? v.riceGrams : 0;
  for (const [name, offers] of Object.entries(v?.quoteHistory || {}))
    if (catalog.has(name) && Array.isArray(offers))
      h.quoteHistory[name] = offers.filter(isOffer).slice(-40);
  if (Number.isSafeInteger(v?.cap) && v.cap >= 0) h.cap = v.cap;
  h.stock = readStock(v?.stock, catalog);
  h.fridgeDrops = fridgeDropsFor(Object.keys(h.stock), v?.fridgeDrops);
  for (const [name, offers] of Object.entries(v?.offers || {}))
    if (catalog.has(name) && Array.isArray(offers)) h.offers[name] = offers.filter(isOffer).slice(-60);
  h.watched = Array.isArray(v?.watched) ? v.watched.filter((n: string) => catalog.has(n)) : [];
  h.favorites = Array.isArray(v?.favorites) ? v.favorites.filter((id: string) => knownRecipes.has(id)) : [];
  for (const [id, extras] of Object.entries(v?.extras || {}))
    if (knownRecipes.has(id) && Array.isArray(extras))
      h.extras[id] = extras.filter((n) => typeof n === "string");
  for (const [date, d] of Object.entries(v?.days || {}) as [string, Day][])
    if (/^\d{4}-\d\d-\d\d$/.test(date) && Array.isArray(d?.featured) && Array.isArray(d?.cooked)) {
      const { menu, openingStock, ...history } = d;
      const ids = Array.isArray(menu)
        ? Array.from(new Set(menu.filter((id) => knownRecipes.has(id)))).slice(0, DAILY_MENU_SIZE)
        : [];
      h.days[date] = ids.length ? { ...history, menu: ids } : history;
      if (!ids.length && !d.cooked.length && openingStock && typeof openingStock === "object" &&
          !Array.isArray(openingStock) && date === manilaDay())
        h.days[date].openingStock = readStock(openingStock, catalog);
    }
  for (const [key, t] of Object.entries(v?.trips || {}) as [string, Trip][])
    if (
      t?.basket &&
      knownRecipes.has(t.basket.recipeId) &&
      Array.isArray(t.basket.rows) &&
      t.paid &&
      key === tripKey(t.day, t.basket.recipeId)
    )
      h.trips[key] = {
        ...t,
        inBag: Array.isArray(t.inBag) ? t.inBag.filter((n) => typeof n === "string") : undefined,
      };
  h.active = typeof v?.active === "string" && h.trips[v.active] ? v.active : null;
  return h;
}
