import { unstable_cache } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { MIN_HEALTHY_PRICES, parseDAPriceIndex } from "@/lib/da-parser";
import { fetchPDFText, findDatedSheet, sheetDate } from "@/lib/da-sheet";
import { buildHouseholdMarket } from "@/lib/market-summary";

// The header and recipe notes share one comparison against the same NCR sheet.
const readPrevious = unstable_cache(
  async (before: string) => {
    const sheet = await findDatedSheet(before, "before");
    if (!sheet) return null;
    const contents = await fetchPDFText(sheet.url);
    const rows = parseDAPriceIndex(contents).filter((row) => row.price !== null && row.price > 0);
    const printedDate = sheetDate(contents);
    if (!printedDate || rows.length < MIN_HEALTHY_PRICES) throw new Error("Hindi kumpleto ang naunang ulat.");
    return {
      date: sheet.date,
      printedDate,
      url: sheet.url,
      region: "ncr",
      prices: buildHouseholdMarket(rows),
    };
  },
  ["ncr-household-previous-v1"],
  { revalidate: 1800 },
);

export async function GET(request: NextRequest) {
  const before = request.nextUrl.searchParams.get("before") || "";
  const timestamp = Date.parse(before);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(before) ||
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== before
  )
    return NextResponse.json({ error: "Kailangan ang petsa ng ulat." }, { status: 400 });
  try {
    const previous = await readPrevious(before);
    return NextResponse.json({ previous }, { headers: { "Cache-Control": "public, max-age=1800" } });
  } catch {
    return NextResponse.json({ previous: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
