import {
  costBasket,
  cheapestPurchase,
  offersFor,
  roundQty,
  usableStock,
  type Need,
  type Basket,
} from "./basket.ts";
import {
  beginTrip,
  buyRow,
  dailyChoice,
  dateAfter,
  finishCooking,
  recordPick,
  type Household,
} from "./household.ts";
import type { SideId } from "./recipe-options.ts";
import { RECIPES, type PriceMap } from "./recipes.ts";
import { bandByKey } from "./servings.ts";

type PlannedDay = {
  basket: Basket;
  date: string;
  id: string;
  name: string;
  needs: Need[];
  cents: number;
  options: { id: string; name: string; cents: number }[];
  side?: SideId;
  replaced: boolean;
};
type WeekRow = { name: string; amount: number; unit: string; cents: number; dishes: string[] };

export function previewWeek(
  home: Household,
  start: string,
  prices: PriceMap,
  priceDate: string,
  cadence: number,
  freezer: boolean,
) {
  let simulation: Household = { ...home, trips: {}, active: null };
  const days: PlannedDay[] = [],
    multiplier = bandByKey(home.band).multiplier;
  let stoppedDate = "";
  let stop: ReturnType<typeof dailyChoice>["stop"];
  const first = home.days[start]?.cooked.length ? dateAfter(start, 1) : start;
  for (let i = 0; i < 7; i++) {
    const date = dateAfter(first, i);
    const baskets = RECIPES.map((r) =>
      costBasket(
        r,
        multiplier,
        simulation,
        prices,
        priceDate,
        simulation.extras[r.id],
        date,
        home.planSides[date],
      ),
    );
    const choice = dailyChoice(baskets, simulation, date);
    const requested = home.planChoices[date];
    const pick = choice.eligible.find((b) => b.recipeId === requested) || choice.pick;
    if (!pick) {
      stoppedDate = date;
      stop = choice.stop;
      break;
    }
    const options = choice.eligible.map((b) => ({ id: b.recipeId, name: b.name, cents: b.cents! }));
    const required = pick.rows.map(({ name, qty, unit, daKey, fallback, section }) => ({
      name,
      qty,
      unit,
      daKey,
      fallback,
      section,
    }));
    days.push({
      basket: pick,
      date,
      id: pick.recipeId,
      name: pick.name,
      needs: required,
      cents: pick.cents!,
      options,
      side: pick.side,
      replaced: !!requested && requested !== pick.recipeId,
    });
    simulation = beginTrip(recordPick(simulation, date, pick.recipeId), date, pick, priceDate);
    const key = simulation.active!;
    for (const row of pick.rows) if (row.buy) simulation = buyRow(simulation, key, row.name, row.cents!);
    simulation = finishCooking(simulation, key, date);
  }

  // Quote each shopping date once. Loose and sealed goods can cover multiple dishes.
  // Without a freezer, move meat and fish purchases to their actual cooking day.
  const batches = new Map<number, Map<string, { need: Need; dishes: string[] }>>();
  // Allocate existing stock by cooking date before grouping the shortages.
  // An undated "sapat" check covers the first portion only.
  const stock = { ...home.stock };
  days.forEach((day, index) => {
    for (const n of day.needs) {
      const current = usableStock(stock[n.name], day.date);
      const owned = Math.max(current?.qty || 0, (current?.enough || 0) >= multiplier ? n.qty : 0);
      const shortage = roundQty(Math.max(0, n.qty - owned));
      const left = roundQty(Math.max(0, owned - n.qty));
      const datedLeft = current?.useBy ? roundQty(Math.max(0, (current.datedQty ?? current.qty) - n.qty)) : 0;
      stock[n.name] = {
        qty: left,
        useBy: datedLeft ? current?.useBy : undefined,
        datedQty: datedLeft || undefined,
      };
      const when =
        !freezer && ["Karne", "Isda"].includes(n.section) ? index : Math.floor(index / cadence) * cadence;
      const batch = batches.get(when) || new Map(),
        old = batch.get(n.name);
      if (shortage)
        batch.set(n.name, {
          need: { ...n, qty: roundQty(shortage + (old?.need.qty || 0)) },
          dishes: [...(old?.dishes || []), day.name],
        });
      batches.set(when, batch);
    }
  });
  const surplus: Record<string, number> = {};
  const trips = Array.from(batches)
    .sort((a, b) => a[0] - b[0])
    .map(([index, needs]) => {
      const rows: WeekRow[] = [];
      let unknown = false;
      for (const { need, dishes } of Array.from(needs.values())) {
        const owned = surplus[need.name] || 0;
        const shortage = roundQty(Math.max(0, need.qty - owned));
        const p = shortage ? cheapestPurchase(shortage, offersFor(need, home, prices, priceDate)) : null;
        if (shortage && !p) {
          unknown = true;
          continue;
        }
        surplus[need.name] = roundQty(owned + (p?.buy || 0) - need.qty);
        if (p) rows.push({ name: need.name, amount: p.buy, unit: need.unit, cents: p.cents, dishes });
      }
      return {
        date: days[index].date,
        rows,
        cents: unknown ? null : rows.reduce((s, r) => s + r.cents, 0),
      };
    });
  return { days, trips, stoppedDate, stop };
}
