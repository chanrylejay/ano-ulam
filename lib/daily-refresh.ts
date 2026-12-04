import { dateAfter, manilaDay } from "./household.ts";

export function refreshDate(request: Request, today = manilaDay()): string {
  return new URL(request.url).pathname === "/api/cron/daily/previous-day"
    ? dateAfter(today, -1)
    : today;
}

export function hasCompleteMenu(raw: unknown, expected: number): boolean {
  let meals = raw;
  if (typeof meals === "string") {
    try { meals = JSON.parse(meals); } catch { return false; }
  }
  if (!Array.isArray(meals) || meals.length !== expected) return false;
  const names = meals.map(meal => meal?.name);
  return names.every(name => typeof name === "string" && name.trim().length > 0)
    && new Set(names).size === expected;
}

/** A run is complete only when both writers confirm the same Manila reporting day. */
export async function refreshDay(
  day: string,
  expectedMeals: number,
  ingestPrices: () => Promise<Response>,
  saveSuggestions: () => Promise<Response>,
): Promise<Response> {
  const priceResponse = await ingestPrices();
  const ingest = await priceResponse.json();
  if (!priceResponse.ok || ingest?.success !== true || ingest.date !== day) {
    return Response.json({ success: false, stage: "ingest", ingest }, {
      status: priceResponse.ok ? 503 : priceResponse.status,
    });
  }

  const menuResponse = await saveSuggestions();
  const suggest = await menuResponse.json();
  if (!menuResponse.ok || suggest?.success !== true || suggest.date !== day || suggest.mealsCount !== expectedMeals) {
    return Response.json({ success: false, stage: "suggest", ingest, suggest }, {
      status: menuResponse.ok ? 503 : menuResponse.status,
    });
  }
  return Response.json({ success: true, date: day, ingest, suggest });
}
