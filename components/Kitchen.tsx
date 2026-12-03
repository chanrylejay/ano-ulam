"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { Region } from "@/lib/regions";
import type { DARecord } from "@/lib/da-parser";
import { buildHouseholdMarket, type MarketReport } from "@/lib/market-summary";
import { RECIPES, type PriceMap } from "@/lib/recipes";
import { costBasket, kitchenIngredients, type Kitchen } from "@/lib/basket";
import { fridgeDropsFor } from "@/lib/fridge-drops";
import { bandByKey } from "@/lib/servings";
import { dailyMenu, emptyHome, HOUSEHOLD_KEY, keepOpeningStock, manilaDay, readHome, recordDailyMenu, type Household } from "@/lib/household";

type Market = MarketReport & { previous?: MarketReport };
type RawPrice = {
  price_prevailing: number;
  commodities: { original_name?: string; name: string; category: string; specification: string };
};
type Change = (home: Household) => Household;
function recipeBaskets(
  kitchen: Kitchen,
  multiplier: number,
  extras: Household["extras"],
  market: Market | null,
  today: string,
) {
  return RECIPES.map((r) =>
    costBasket(r, multiplier, kitchen, market?.prices || {}, market?.date || "", extras[r.id], today),
  );
}
const MARKET_KEY = "anoulam.market.v2";

function usePreviousReport(before: string, region: Region, saved?: MarketReport) {
  const [published, setPublished] = useState<{ before: string; report: MarketReport } | null>(null);
  useEffect(() => {
    if (region !== "ncr" || !before) return;
    const request = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/prices/previous?" + new URLSearchParams({ before }), { signal: request.signal });
        if (!response.ok) return;
        const { previous } = await response.json();
        if (!request.signal.aborted && previous?.prices && previous.date < before &&
            (previous.printedDate || previous.date) < before) {
          setPublished({ before, report: previous });
        }
      } catch {
        // A locally observed report is also usable offline.
      }
    }
    void load();
    return () => request.abort();
  }, [before, region]);
  const local = saved && (!saved.region || saved.region === region) && saved.date < before ? saved : undefined;
  if (region === "ncr" && published?.before === before &&
      (published.report.printedDate || published.report.date) >= (local?.date || "")) return published.report;
  return local;
}

function useKitchenState() {
  const pathname = usePathname();
  const [home, setHome] = useState(emptyHome);
  const region = home.region;
  const needsMarket = pathname !== "/prices" && pathname !== "/about" && !pathname.startsWith("/ulam/");
  const memory = useRef(home);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [cachedMarket, setMarket] = useState<Market | null>(null);
  const market = (cachedMarket?.region || "ncr") === region ? cachedMarket : null;
  const comparison = usePreviousReport(pathname === "/" ? market?.date || "" : "", region, market?.previous);
  const [error, setError] = useState(false);
  const [checkedDay, setCheckedDay] = useState("");
  const [retry, setRetry] = useState(0);
  const [today, setToday] = useState("");
  useEffect(() => {
    function sync() {
      try {
        const value = readHome(localStorage);
        memory.current = value;
        setHome(value);
      } catch {
        setStorageError(true);
      }
    }
    function dayChanged() {
      setToday(manilaDay());
    }
    function storage(e: StorageEvent) {
      if (!e.key || e.key === HOUSEHOLD_KEY) sync();
    }
    sync();
    dayChanged();
    setReady(true);
    const timer = window.setInterval(dayChanged, 30000);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", dayChanged);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", dayChanged);
    };
  }, []);
  useEffect(() => {
    if (!ready || !today || !needsMarket) return;
    const cacheKey = region === "ncr" ? MARKET_KEY : MARKET_KEY + "." + region;
    setError(false);
    let stopped = false;
    let last: Market | null = null;
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || "null");
      if (saved && typeof saved.date === "string" && (region !== "ncr" || saved.date <= today) && saved.prices) {
        last = saved;
        setMarket(saved);
      }
    } catch {}
    async function refresh() {
      try {
        const response = await fetch(
          region === "ncr" ? "/api/prices?all=1" : "/api/prices?region=" + region,
          { cache: "no-store" },
        );
        if (!response.ok) throw Error();
        const data = await response.json();
        if (
          !data.date ||
          !data.prices ||
          (region === "ncr"
            ? !Array.isArray(data.prices) || !data.prices.length
            : data.region !== region || !Object.keys(data.prices).length)
        )
          throw Error();
        const rows: DARecord[] =
          region !== "ncr"
            ? []
            : data.prices.map((p: RawPrice) => ({
                name: p.commodities.original_name || p.commodities.name,
                category: p.commodities.category,
                specification: p.commodities.specification || "",
                price: Number(p.price_prevailing),
              }));
        const prices = region === "ncr" ? buildHouseholdMarket(rows) : (data.prices as PriceMap);
        const date = manilaDay(new Date(data.date));
        const history = last && last.date < date ? { date: last.date, prices: last.prices, region } : last?.previous;
        const previous = history && history.date < date ? history : undefined;
        const snapshot: Market = last && last.date > date && last.date !== data.replacesDate
          ? last : { prices, date, previous, region };
        last = snapshot;
        if (stopped) return;
        setMarket(snapshot);
        setError(false);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(snapshot));
        } catch {}
      } catch {
        if (!stopped) setError(true);
      } finally {
        if (!stopped) setCheckedDay(region + today);
      }
    }
    refresh();
    window.addEventListener("online", refresh);
    return () => {
      stopped = true;
      window.removeEventListener("online", refresh);
    };
  }, [today, retry, needsMarket, region, ready]);
  const update = useCallback((change: Change, requireStorage = false) => {
    function apply() {
      let previous = memory.current;
      try {
        if (localStorage.getItem(HOUSEHOLD_KEY)) previous = readHome(localStorage);
      } catch {}
      let next = keepOpeningStock(previous, change(previous), manilaDay());
      if (next.stock !== previous.stock && next.fridgeDrops === previous.fridgeDrops) {
        next = { ...next, fridgeDrops: fridgeDropsFor(Object.keys(next.stock), previous.fridgeDrops) };
      }
      if (next !== previous) {
        try {
          localStorage.setItem(HOUSEHOLD_KEY, JSON.stringify(next));
          setStorageError(false);
        } catch {
          setStorageError(true);
          if (requireStorage) return false;
        }
      }
      memory.current = next;
      setHome(next);
      return true;
    }
    // Serializes two open tabs confirming the same purchase.
    if (navigator.locks) return navigator.locks.request(HOUSEHOLD_KEY, apply).catch(apply);
    return Promise.resolve(apply());
  }, []);
  const band = bandByKey(home.band);
  const { stock, offers, extras, marketName, riceGrams, mixAnnatto, swaps, personalRecipes, optionalIngredients, customIngredients } = home;
  const ingredientCatalog = useMemo(() => kitchenIngredients({ customIngredients }), [customIngredients]);
  const baskets = useMemo(() => {
    const kitchen = { stock, offers, marketName, riceGrams, mixAnnatto, swaps, region, personalRecipes, optionalIngredients, customIngredients };
    return recipeBaskets(kitchen, band.multiplier, extras, market, today);
  }, [
    band.multiplier,
    stock,
    offers,
    extras,
    marketName,
    riceGrams,
    mixAnnatto,
    swaps,
    personalRecipes,
    optionalIngredients,
    customIngredients,
    region,
    market,
    today,
  ]);
  const daily = useMemo(() => (today ? dailyMenu(baskets, home, today) : null), [baskets, home, today]);
  const priceChecked = checkedDay === region + today || market?.date === today;
  const day = home.days[today];
  const menuSet = !!(day?.menu?.length || day?.cooked.length);
  const needsMenu = !menuSet && !!(daily?.menu.length || day?.openingStock);
  useEffect(() => {
    if (!ready || !today || !needsMarket || !priceChecked || !needsMenu) return;
    void update((latest) => {
      if (manilaDay() !== today || latest.region !== region || latest.days[today]?.menu?.length) return latest;
      return recordDailyMenu(latest, today, (kitchen) =>
        recipeBaskets(kitchen, bandByKey(kitchen.band).multiplier, kitchen.extras, market, today));
    });
  }, [ready, today, needsMarket, priceChecked, needsMenu, region, market, update]);
  return {
    home,
    update,
    band,
    market,
    comparison,
    error,
    storageError,
    ready: ready && !!today && (!!market || priceChecked) &&
      (pathname !== "/" || menuSet || (priceChecked && !needsMenu)),
    priceChecked,
    pantryReady: ready,
    today,
    daily,
    baskets,
    ingredientCatalog,
    retry: () => setRetry((n) => n + 1),
  };
}
const Context = createContext<ReturnType<typeof useKitchenState> | null>(null);
export function KitchenProvider({ children }: { children: ReactNode }) {
  const value = useKitchenState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useKitchen() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("KitchenProvider is required");
  return ctx;
}
