import assert from "node:assert/strict";
import test from "node:test";
import { refreshDate, refreshDay, hasCompleteMenu } from "../lib/daily-refresh.ts";
import { manilaDay } from "../lib/household.ts";
import { DEFAULT_SELECTION } from "../lib/recipes.ts";

const day = "2026-12-04";
const count = DEFAULT_SELECTION.count;
const prices = { success: true, date: day, stored: 235 };
const suggestions = { success: true, date: day, mealsCount: count };
const reply = (body, status = 200) => async () => Response.json(body, { status });

test("late or failed ingestion stops the run before suggestions", async () => {
  for (const [status, body, expected] of [
    [503, { status: "waiting_for_sheet", latestDate: "2026-12-03" }, 503],
    [500, { error: "Failed to ingest prices" }, 500],
    [200, { ...prices, date: "2026-12-03" }, 503],
  ]) {
    const response = await refreshDay(day, count, reply(body, status), () => assert.fail("Menu writer ran"));
    assert.equal(response.status, expected);
    assert.equal((await response.json()).success, false);
  }
});

test("a failed, stale or incomplete menu cannot give the combined job a green result", async () => {
  for (const [status, body, expected] of [
    [500, { error: "Could not save menu" }, 500],
    [200, { mealsCount: count }, 503],
    [200, { ...suggestions, date: "2026-12-03" }, 503],
    [200, { ...suggestions, mealsCount: count - 1 }, 503],
  ]) {
    const response = await refreshDay(day, count, reply(prices), reply(body, status));
    assert.equal(response.status, expected);
    assert.equal((await response.json()).stage, "suggest");
  }
});

test("a successful retry accepts both newly written and already confirmed data", async () => {
  for (const menu of [suggestions, { ...suggestions, message: "Suggestions already exist for today" }]) {
    const response = await refreshDay(day, count, reply(prices), reply(menu));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, date: day, ingest: prices, suggest: menu });
  }
});

test("only a full saved menu of distinct dishes counts as complete", () => {
  const meals = Array.from({ length: count }, (_, i) => ({ name: String(i + 1) }));
  assert.equal(hasCompleteMenu(JSON.stringify(meals), count), true);
  assert.equal(hasCompleteMenu(meals, count), true);
  for (const invalid of [null, "broken JSON", "[]", meals.slice(1), [...meals.slice(1), meals[1]], [...meals.slice(1), {}]]) {
    assert.equal(hasCompleteMenu(invalid, count), false);
  }
});

test("today rolls over at midnight Manila", () => {
  assert.equal(manilaDay(new Date("2026-12-03T15:59:59Z")), "2026-12-03");
  assert.equal(manilaDay(new Date("2026-12-03T16:00:00Z")), day);
});

test("the next morning can complete the previous report under its original date", () => {
  const current = new Request("https://example.test/api/cron/daily");
  const previous = new Request(current.url + "/previous-day");
  assert.equal(refreshDate(current, "2026-12-05"), "2026-12-05");
  assert.equal(refreshDate(previous, "2026-12-05"), day);
  assert.equal(refreshDate(previous, "2027-01-01"), "2026-12-31");
});
