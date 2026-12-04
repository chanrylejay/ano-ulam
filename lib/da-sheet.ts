import * as cheerio from "cheerio";
import { MIN_HEALTHY_PRICES, parseDAPriceIndex } from "./da-parser";

const INDEX = "https://www.da.gov.ph/price-monitoring/";

async function publishedSheets(fresh = false) {
  const listing = await fetch(INDEX, fresh ? { cache: "no-store" } : { next: { revalidate: 1800 } });
  if (!listing.ok) throw new Error("Hindi mabasa ang DA price monitoring.");
  const $ = cheerio.load(await listing.text());
  return $("a[href]").toArray().flatMap((a) => {
    const href = $(a).attr("href") || "";
    return isDailySheet(href) ? [{ href, label: $(a).text().trim() }] : [];
  });
}

export async function findLatestPDFUrl(): Promise<string | null> {
  const first = (await publishedSheets())[0];
  return first ? new URL(first.href, INDEX).href : null;
}

export async function findDatedSheet(day: string, boundary: "before" | "on-or-before", fresh = false) {
  let latest: { href: string; date: string } | undefined;
  for (const { href, label } of await publishedSheets(fresh)) {
    if (!/^[A-Za-z]+\s+\d{1,2},\s*\d{4}$/.test(label)) continue;
    const parsed = Date.parse(label + " 12:00:00 UTC");
    if (!Number.isFinite(parsed)) continue;
    const date = new Date(parsed).toISOString().slice(0, 10);
    if (date > day || (boundary === "before" && date === day)) continue;
    if (!latest || date > latest.date) latest = { date, href };
  }
  return latest && { date: latest.date, url: new URL(latest.href, INDEX).href };
}

function isDailySheet(href: string) {
  return /(?:daily[-_ ]price[-_ ]index|[-_]DPI(?:[-_.]|$))/i.test(href) && /\.pdf(?:$|\?)/i.test(href);
}

export function sheetDate(text: string): string | null {
  const date = text.match(
    /\((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s*([A-Za-z]+\s+\d{1,2},\s+\d{4})\)/i,
  );
  if (!date) return null;
  const time = Date.parse(date[1] + " 12:00:00 UTC");
  return Number.isFinite(time) ? new Date(time).toISOString().slice(0, 10) : null;
}

export async function fetchPDFText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Hindi mabasa ang PDF ng DA.");
  const buffer = Buffer.from(await response.arrayBuffer());
  const pdf = (await import("pdf-parse")).default;
  return (await pdf(buffer)).text;
}

// Dev visits read the official public sheet. No database connection is needed.
async function readDevelopmentSheet() {
  const path = process.env.ANO_ULAM_DEV_PDF;
  let text: string;
  if (path) {
    const pdf = (await import("pdf-parse")).default;
    const { readFile } = await import("node:fs/promises");
    text = (await pdf(await readFile(path))).text;
  } else {
    const url = await findLatestPDFUrl();
    if (!url) throw new Error("Walang nakitang DA price sheet.");
    text = await fetchPDFText(url);
  }
  return marketSheet(text);
}

export function marketSheet(text: string) {
  const date = sheetDate(text);
  const records = parseDAPriceIndex(text).filter((r) => r.price !== null && r.price > 0);
  if (!date || records.length < MIN_HEALTHY_PRICES)
    throw new Error("Hindi kumpleto ang DA price sheet.");
  const prices = records.map((r) => ({
    id: `da:${date}:${r.category}:${r.name}`,
    commodity_id: `da:${r.category}:${r.name}`,
    price_date: date,
    price_prevailing: r.price!,
    name: r.name,
    category: r.category,
    specification: r.specification,
  }));
  return { date, prices };
}

let cache: { until: number; result: ReturnType<typeof readDevelopmentSheet> } | undefined;
export function developmentSheet() {
  if (!cache || cache.until < Date.now()) {
    cache = {
      until: Date.now() + 30 * 60_000,
      result: readDevelopmentSheet().catch((error) => {
        cache = undefined;
        throw error;
      }),
    };
  }
  return cache.result;
}
