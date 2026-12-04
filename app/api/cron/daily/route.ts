export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { NextRequest, NextResponse } from "next/server";
import { POST as ingestPrices } from "../ingest/route";
import { POST as saveSuggestions } from "../suggest/route";
import { refreshDate, refreshDay } from "@/lib/daily-refresh";
import { DEFAULT_SELECTION } from "@/lib/recipes";

export async function GET(request: NextRequest) {
  return POST(request);
}

export async function POST(request: NextRequest) {
  try {
    // ── Auth: support both manual and Vercel Cron ────────
    const cronSecret =
      request.headers.get("x-cron-secret") ||
      request.headers.get("authorization")?.replace("Bearer ", "");

    if (!process.env.CRON_SECRET || cronSecret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return await refreshDay(
      refreshDate(request), DEFAULT_SELECTION.count,
      () => ingestPrices(request), () => saveSuggestions(request),
    );
  } catch (error) {
    console.error("Daily cron failed:", error);
    return NextResponse.json(
      { success: false, error: "Daily refresh failed" },
      { status: 500 },
    );
  }
}
