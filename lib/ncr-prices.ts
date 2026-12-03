import { unstable_cache } from "next/cache";
import { hasMixedMeatSections } from "./da-parser";
import { fetchPDFText, findDatedSheet, marketSheet } from "./da-sheet";

const readPublishedMarket = unstable_cache(async (through: string) => {
  const sheet = await findDatedSheet(through, "on-or-before");
  if (!sheet) throw new Error("No published NCR price sheet for this date.");
  const market = marketSheet(await fetchPDFText(sheet.url));
  if (market.date !== sheet.date || hasMixedMeatSections(market.prices)) {
    throw new Error("Could not verify the date and meat sections of the NCR price sheet.");
  }
  return market;
}, ["ncr-published-market-v1"], { revalidate: 1800 });

export async function readNcrPrices(through: string) {
  const { sql } = await import("./db");
  const prices = await sql`SELECT p.id, p.commodity_id, p.price_date::text AS price_date,
                                  p.price_prevailing, c.name, c.category, c.specification
                             FROM prices p JOIN commodities c ON p.commodity_id = c.id
                            WHERE p.price_date = (SELECT MAX(price_date) FROM prices WHERE price_date <= ${through}::date)
                              AND p.price_prevailing IS NOT NULL
                            ORDER BY p.price_prevailing ASC`;
  const date: string | null = prices[0]?.price_date ?? null;
  if (!date || !hasMixedMeatSections(prices)) {
    return { prices, date, replacesDate: null };
  }

  // The old importer merged even identically named cuts from different animals.
  // Their species and reporting day can only be recovered from the printed sheet.
  const published = await readPublishedMarket(date);
  return { ...published, replacesDate: date };
}
