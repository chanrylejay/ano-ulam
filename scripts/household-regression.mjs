import assert from "node:assert/strict";
import test from "node:test";
import {
  costBasket,
  cheapestPurchase,
  cookingAmount,
  extraIngredientOptions,
  kitchenIngredients,
  needsFor,
  optionalNames,
  offersFor,
  pesos,
  pesosForReason,
  savingsForReason,
  purchaseAmount,
} from "../lib/basket.ts";
import {
  onePurchaseChoices,
  targetPrice,
  matchesIngredient,
  ingredientLinksForRecord,
} from "../lib/meal-finder.ts";
import { cookingSteps, swaps } from "../lib/recipe-options.ts";
import { ingredients } from "../lib/basket.ts";
import { regionalMarket } from "../lib/regions.ts";
import { cheapestOnMenu, dishReason } from "../lib/dish-reason.ts";
import { effectiveAvoided } from "../lib/avoid-preferences.ts";
import { fridgeDropsFor } from "../lib/fridge-drops.ts";
import { fitFridgePile, layOutFridge, rememberFridgePositions } from "../lib/fridge-pile.ts";
import { previewWeek } from "../lib/week.ts";
import { RECIPES, RECIPE_DA_KEYS } from "../lib/recipes.ts";
import { buildHouseholdMarket } from "../lib/market-summary.ts";
import { addRecipeToCart, cartGroup, groceryCartGroup, recipeCartState, setGroceryInCart, shoppingDishes, shoppingItems } from "../lib/shopping-list.ts";
import { marketReceipt, receiptText } from "../lib/market-receipt.ts";
import { parseDAPriceIndex, buildPriceMap, hasMixedMeatSections } from "../lib/da-parser.ts";
import {
  emptyHome,
  expiringRows,
  readHome,
  recordPick,
  setRecipeStock,
  setChecklistStock,
  savePersonalRecipe,
  manilaDay,
  dailyChoice,
  dailyMenu,
  keepOpeningStock,
  recordDailyMenu,
  beginTrip,
  buyRow,
  finishCooking,
  recentIds,
  rotationReturns,
  markInBag,
  HOUSEHOLD_KEY,
} from "../lib/household.ts";

const date = "2026-11-26",
  r = (id) => RECIPES.find((x) => x.id === id);
const veg = (name, qty, unit = "pcs", label = qty + " pcs", key = null) => ({
  name,
  qty,
  unit,
  amount: label,
  daKey: key,
  optional: false,
});
const model = {
  id: "sample",
  name: "Sample",
  servings: "1-3",
  ingredients: [veg("Sibuyas", 1), veg("Kalamansi", 3)],
  steps: [],
  pantryItems: [],
};
const offer = (size, price) => ({ size, price, date, source: "Suki" });
const calc = (h, m = 1, recipe = model, prices = {}) => costBasket(recipe, m, h, prices, date);

test("An optional ingredient follows its dish, switch, servings and shopping cart across reload", () => {
  const dish = r("ginisang-sayote");
  let home = emptyHome();
  home.optionalIngredients[dish.id] = [{ name: "Kalamansi", qty: 3 }];
  home.extras[dish.id] = ["Kalamansi"];
  home.stock.Kalamansi = { qty: 1 };
  home = readHome({ getItem: key => key === HOUSEHOLD_KEY ? JSON.stringify(home) : null });
  const price = (kitchen, multiplier = 1) => costBasket(dish, multiplier, kitchen, {}, date, kitchen.extras[dish.id]);
  const selected = price(home, 2).rows.find(row => row.name === "Kalamansi");
  assert.deepEqual([selected.qty, selected.shortage, selected.cents], [6, 5, 1000]);
  assert.deepEqual(extraIngredientOptions(r("sopas"), home), []);
  const off = { ...home, extras: { [dish.id]: [] } };
  assert.equal(price(off).rows.some(row => row.name === "Kalamansi"), false);
  assert.equal(extraIngredientOptions(dish, off)[0].name, "Kalamansi");
  const personal = savePersonalRecipe(home, dish.id, [{ name: "Sibuyas", qty: 1, unit: "pc" }], date);
  const cart = addRecipeToCart(personal, date, price(personal), date);
  assert.deepEqual(Object.values(cart.trips)[0].inBag, ["Sibuyas", "Kalamansi"]);
  const promoted = savePersonalRecipe(home, dish.id, [{ name: "Kalamansi", qty: 9, unit: "pc" }], date);
  assert.deepEqual(extraIngredientOptions(dish, promoted), []);
  assert.deepEqual(price(promoted).rows.map(row => [row.name, row.qty]), [["Kalamansi", 9]]);
});

const datedMarket = { date, region: "ncr", prices: { "Chicken Breast": 210, Carrots: 80 } };
const earlierMarket = { date: "2026-11-25", region: "ncr", prices: { "Chicken Breast": 215, Carrots: 80 } };
const priceLanguage = /nagmura|bumaba|mas mura|mas magaan sa bulsa/i;
const reportOrInstruction = /₱|\/kg|pesos?|\bpiso\b|ang tipid|kumpara|Sa tala ng DA|\b(?:hiwain|lutuin ang macaroni|pakuluan|palambutin|ilagay|igisa|baligtarin)\b/i;
const noteFor = (id, home, current = datedMarket, earlier = earlierMarket, today = date) =>
  dishReason(costBasket(r(id), 1, home, current?.prices || {}, current?.date || today, [], today), home, today, current, earlier);

test("Bakit gives every standard dish its own invitation, stable while browsing and varied across days", () => {
  const home = emptyHome();
  const notes = RECIPES.map(recipe => noteFor(recipe.id, home, null));
  assert.equal(new Set(notes).size, RECIPES.length);
  // A pantry-free card with no market signal must still have its own recommendation.
  assert.ok(notes.every(note => !/ang kailangan mong bilhin|mga kailangan mo pang bilhin/.test(note)));
  for (const [i, recipe] of RECIPES.entries()) {
    const next = noteFor(recipe.id, home, null, undefined, "2026-11-27");
    assert.equal(notes[i], noteFor(recipe.id, home, null));
    assert.notEqual(notes[i], next, recipe.id);
    for (const line of [notes[i], next]) {
      assert.doesNotMatch(line, reportOrInstruction);
      assert.equal((line.match(/[.!?]/g) || []).length, 1, recipe.id);
    }
  }
  const samples = ["sopas", "ginataang-sitaw-at-kalabasa", "ginisang-sayote-at-baboy"].map(id => noteFor(id, home));
  assert.equal(new Set(samples.map(note => note.split(" ").slice(0, 3).join(" "))).size, 3);
  assert.match(samples[0], /sopas/i);
  assert.match(samples[1], /kalabasa/);
  assert.match(samples[2], /baboy/);
});

test("Bakit names real usable pantry ingredients and gives a qualitative trend for what is still needed", () => {
  const empty = emptyHome();
  const home = { ...empty, stock: { Carrots: { qty: 100 }, Tilapia: { qty: 500 } } };
  const note = noteFor("sopas", home);
  assert.match(note, /carrots/);
  assert.match(note, /dibdib ng manok/);
  assert.match(note, priceLanguage);
  assert.doesNotMatch(note, /tilapia/i);
  assert.doesNotMatch(note, reportOrInstruction);
  assert.equal((note.match(/[.!?]/g) || []).length, 2);
  assert.notEqual(note, noteFor("sopas", empty));
  const partial = { ...empty, stock: { Carrots: { qty: 20 } } };
  const carrotNow = { date, prices: { Carrots: 85 } };
  const carrotThen = { date: earlierMarket.date, prices: { Carrots: 95 } };
  const partlyOwned = noteFor("sopas", partial, carrotNow, carrotThen);
  assert.match(partlyOwned, /carrots/);
  assert.match(partlyOwned, priceLanguage);
  assert.doesNotMatch(partlyOwned, /na lang ang kulang|wala ka nang kailangang bilhin/);
  const expired = { ...empty, stock: { Carrots: { qty: 100, useBy: "2026-11-25" } } };
  assert.equal(noteFor("sopas", expired), noteFor("sopas", empty));
  const soon = { ...empty, stock: { Carrots: { qty: 100, useBy: date } } };
  assert.match(noteFor("sopas", soon), /carrots na balak mong ubusin ngayon/);
  const withGata = { ...empty, stock: { Bawang: { qty: 1 }, Sibuyas: { qty: 1 }, Gata: { qty: 100 } } };
  assert.doesNotMatch(noteFor("ginataang-kalabasa", withGata), /bawang|sibuyas/);
  assert.notEqual(noteFor("ginataang-kalabasa", withGata), noteFor("ginataang-kalabasa", empty));
  const eggs = { date, prices: { "Chicken Egg (White Medium)": 8.25 } };
  const oldEggs = { date: earlierMarket.date, prices: { "Chicken Egg (White Medium)": 8.75 } };
  assert.match(noteFor("tortang-talong", empty, eggs, oldEggs), /medium na itlog/);
});

test("Bakit only reports a fall in a comparable current market price used in this basket", () => {
  const home = emptyHome();
  const basket = costBasket(r("sopas"), 1, home, datedMarket.prices, date);
  const baseline = dishReason(basket, home, date, null);
  for (const prior of [undefined, { ...earlierMarket, region: "davao" }, { ...earlierMarket, date },
    { ...earlierMarket, printedDate: date }, { ...earlierMarket, date: "2026-09-01" },
    { ...earlierMarket, prices: {} }, { ...earlierMarket, prices: datedMarket.prices },
    { ...earlierMarket, prices: { "Chicken Breast": 150 } }]) {
    assert.equal(dishReason(basket, home, date, datedMarket, prior), baseline);
  }
  for (const current of [{ ...datedMarket, region: "davao" }, { ...datedMarket, date: "2026-11-27" },
    { ...datedMarket, printedDate: "2026-11-24" }]) {
    assert.equal(dishReason(basket, home, date, current, earlierMarket), baseline);
  }
  assert.doesNotMatch(noteFor("sopas", home, datedMarket, earlierMarket, "2026-11-27"), priceLanguage);
  const local = { ...home, offers: { "Chicken Breast": [offer(250, 20)] } };
  assert.doesNotMatch(noteFor("sopas", local), priceLanguage);
});

test("Bakit respects a household recipe, full pantry, budget, and the whole daily menu", () => {
  const home = { ...emptyHome(), personalRecipes: { sopas: [{ name: "Carrots", qty: 80 }] } };
  const bare = noteFor("sopas", home);
  assert.match(bare, /carrots/);
  assert.doesNotMatch(bare, /manok|macaroni|gatas/);
  const stocked = { ...home, stock: { Carrots: { qty: 80 } } };
  assert.match(noteFor("sopas", stocked), /carrots.*wala ka nang kailangang bilhin/);
  assert.match(noteFor("sopas", { ...home, cap: 100 }), /lampas sa badyet/i);
  const a = { ...calc(emptyHome()), recipeId: "a", cents: 500 }, b = { ...a, recipeId: "b", cents: 400 };
  assert.equal(cheapestOnMenu([a, b]), "b");
  for (const menu of [[b], [b, { ...a, cents: 400 }], [b, { ...a, cents: null }]]) assert.equal(cheapestOnMenu(menu), undefined);
  assert.match(dishReason(b, emptyHome(), date, null, undefined, true), /pinakamurang ulam sa menu mo/);
  assert.doesNotMatch(dishReason(a, emptyHome(), date, null), /pinakamura/);
});

test("Stickers descend at the released x and tip off one-sided contacts in either direction", () => {
  for (const [width, size] of [[442, 66.4], [180, 44]]) {
    for (const direction of [1, -1]) {
      const x = direction === 1 ? .2 : .8;
      const spacing = .6 * size / width;
      const drops = ["Luya", "Kalamansi", "Bigas"].map((name, i) => ({ name, x: x + i * spacing * direction }));
      const [ginger, ...rolling] = layOutFridge(drops, width, size).pieces;
      assert.deepEqual(ginger.path, [{ left: x * width - size / 2, bottom: 2 }]);
      rolling.forEach(({ left, bottom, path }, i) => {
        assert.equal(path[0].left, drops[i + 1].x * width - size / 2);
        assert.ok(path[0].bottom > size / 3);
        assert.ok((left - path[0].left) * direction > 0);
        assert.ok(path.every((position, j) => j === 0 || position.bottom <= path[j - 1].bottom));
        assert.equal(bottom, 2);
        assert.deepEqual(path.at(-1), { left, bottom });
      });
    }
  }
});

test("Stickers stay on a balanced stack, in a pocket, or against a wall while supported", () => {
  const width = 442, size = 66.4;
  const stacked = ["Bigas", "Asukal", "Asin"].map(name => ({ name, x: .5 }));
  const [rice, sugar, salt] = layOutFridge(stacked, width, size).pieces;
  assert.equal(sugar.left, rice.left);
  assert.equal(salt.left, sugar.left);
  assert.ok(sugar.bottom > rice.bottom + size / 2);
  assert.ok(salt.bottom > sugar.bottom + size / 2);
  assert.equal(layOutFridge(stacked.slice(1), width, size).pieces[0].bottom, 2);

  const pocket = [{ name: "Bigas", x: .4 }, { name: "Asukal", x: .6 }, { name: "Kalamansi", x: .5 }];
  const [left, right, held] = layOutFridge(pocket, width, size).pieces;
  assert.ok(held.left > left.left && held.left < right.left);
  assert.ok(held.bottom > size / 3);
  assert.equal(layOutFridge(pocket.slice(1), width, size).pieces[1].bottom, 2);
  assert.equal(layOutFridge([pocket[0], pocket[2]], width, size).pieces[1].bottom, 2);

  const edge = [{ name: "Luya", x: .9 }, { name: "Kalamansi", x: .98 }];
  const [, braced] = layOutFridge(edge, width, size).pieces;
  assert.equal(braced.left, width - size);
  assert.ok(braced.bottom > size / 3);
  assert.deepEqual(rememberFridgePositions(edge, width, size), edge);
});

test("Rolled stickers preserve where they landed when a support is removed and the pantry reloads", () => {
  const width = 442, size = 66.4;
  const drops = [{ name: "Luya", x: .2 }, { name: "Kalamansi", x: .29 }, { name: "Bigas", x: .38 }];
  const [, ...before] = layOutFridge(drops, width, size).pieces;
  const [ginger, ...remaining] = rememberFridgePositions(drops, width, size);
  assert.deepEqual(ginger, drops[0]);
  assert.deepEqual(remaining.map(drop => drop.x), [.29, .38]);
  remaining.forEach(({ restingX }, i) => assert.equal(restingX, (before[i].left + size / 2) / width));

  const stock = Object.fromEntries(remaining.map(({ name }) => [name, { qty: 1 }]));
  const storage = JSON.stringify({ stock, fridgeDrops: remaining });
  const home = readHome({ getItem: key => key === HOUSEHOLD_KEY ? storage : null });
  assert.deepEqual(home.fridgeDrops, remaining);
  layOutFridge(home.fridgeDrops, width, size).pieces.forEach(({ left, bottom }, i) => {
    assert.ok(Math.abs(left - before[i].left) < .01);
    assert.equal(bottom, 2);
  });
});

test("A landscape fridge fits the whole pile and keeps ordinary stickers at full size", () => {
  const drops = fridgeDropsFor([...ingredients.keys()], null);
  for (const [width, maxSize, height] of [[540, 62, 300], [265, 46, 96]]) {
    const sparse = fitFridgePile(drops.slice(0, 1), width, maxSize, height);
    assert.equal(sparse.size, maxSize);
    for (const inventory of [drops, drops.map(drop => ({ ...drop, x: .5 }))]) {
      const fitted = fitFridgePile(inventory, width, maxSize, height);
      assert.ok(fitted.size < maxSize);
      assert.equal(fitted.pieces.length, inventory.length);
      for (const { left, bottom } of fitted.pieces) {
        assert.ok(left >= 0 && left + fitted.size <= width + .01);
        assert.ok(bottom >= 0 && bottom + fitted.size <= height);
      }
    }
  }
});

test("A dense pantry lays out deterministically inside the bin at desktop and mobile widths", () => {
  const drops = fridgeDropsFor([...ingredients.keys()], null);
  for (const [width, size] of [[442, 66.4], [120.3, 44]]) {
    const layout = layOutFridge(drops, width, size);
    assert.deepEqual(layOutFridge(drops, width, size), layout);
    for (const { left, bottom, path } of layout.pieces) {
      assert.deepEqual(path.at(-1), { left, bottom });
      for (const point of path) {
        assert.ok(point.left >= 0 && point.left <= width - size);
        assert.ok(Number.isFinite(point.bottom) && point.bottom >= 2);
      }
    }
  }
});

test("Saved drops survive a pantry reload, and old pantries get stable positions", () => {
  const stock = { Bawang: { qty: 2 }, Itlog: { qty: 4 } };
  const saved = [{ name: "Itlog", x: .87 }, { name: "Bawang", x: .13 }];
  const home = readHome({ getItem: key => key === HOUSEHOLD_KEY ? JSON.stringify({ stock, fridgeDrops: saved }) : null });
  assert.deepEqual(home.fridgeDrops, saved);
  assert.equal(home.stock.Bawang.qty, 2);
  const legacy = fridgeDropsFor(Object.keys(stock), null);
  assert.deepEqual(fridgeDropsFor(Object.keys(stock), [{ name: "Itlog", x: 3 }, { name: "Unknown", x: 0 }]), legacy);
  assert.equal(fridgeDropsFor(["Itlog"], legacy)[0].x, legacy[1].x);
  for (const restingX of [-1, 2, "0.2", NaN, Infinity]) {
    assert.deepEqual(fridgeDropsFor(["Itlog"], [{ ...saved[0], restingX }]), [saved[0]]);
  }
});

test("A personal recipe survives reload, uses pantry stock and tingi lots, and keeps the dish's rotation", () => {
  const dish = r("ginisang-upo");
  const home = emptyHome();
  const lines = [
    { name: "Sibuyas", qty: 2, unit: "pc" },
    { name: "Kalamansi", qty: 4, unit: "pc" },
    { name: "Dahon ng kari", qty: 50, unit: "g", lot: { size: 20, price: 3 } },
  ];
  const edited = savePersonalRecipe(home, dish.id, lines, date);
  const stocked = setRecipeStock(setRecipeStock(edited, "Sibuyas", 1, date), "Dahon ng kari", 10, date);
  const reloaded = readHome({ getItem: () => JSON.stringify(stocked) });
  const basket = calc(reloaded, 1, dish);
  assert.deepEqual(basket.rows.map(({ name, qty, owned, buy, cents }) => [name, qty, owned, buy, cents]), [
    ["Sibuyas", 2, 1, 1, 500], ["Kalamansi", 4, 0, 6, 1000], ["Dahon ng kari", 50, 10, 40, 600],
  ]);
  assert.equal(basket.cents, 2100);
  assert.equal(calc(reloaded, 2, dish).cents, 4500);
  const trip = beginTrip(reloaded, date, basket, date);
  assert.equal(trip.trips[trip.active].basket.cents, 2100);
  assert.equal(dailyChoice([basket], recordPick(trip, date, dish.id), "2026-11-27").pick, undefined);
  const restored = savePersonalRecipe(reloaded, dish.id, null, date);
  assert.equal(restored.personalRecipes[dish.id], undefined);
  assert.ok(calc(restored, 1, dish).rows.some((row) => row.name === "Upo"));
  assert.equal(restored.stock["Dahon ng kari"].qty, 10);
  assert.ok(!calc(home, 1, dish).personal);
});

test("Unpriced personal ingredients remain unknown until covered, and household rice and sides combine once", () => {
  const dish = r("ginisang-upo");
  const edited = savePersonalRecipe(emptyHome(), dish.id, [{ name: "Sangkap ni Nanay", qty: 1, unit: "pc" }], date);
  assert.equal(calc(edited, 1, dish).cents, null);
  assert.equal(dailyChoice([calc(edited, 1, dish)], edited, date).pick, undefined);
  assert.equal(calc(setRecipeStock(edited, "Sangkap ni Nanay", 1, date), 1, dish).cents, 0);
  const withSides = savePersonalRecipe(edited, dish.id, [
    { name: "Bigas", qty: 100, unit: "g" }, { name: "Kamatis", qty: 50, unit: "g" },
  ], date);
  const priced = costBasket(dish, 2, { ...withSides, riceGrams: 100 }, {}, date, [], date, "kamatis");
  assert.deepEqual(priced.rows.map(({name, qty}) => [name, qty]), [["Bigas",400],["Kamatis",400]]);
});

test("Recipe validation preserves other versions and the saved units and prices of personal ingredients", () => {
  const home = savePersonalRecipe(emptyHome(), "sopas", [
    { name: "Sangkap ni Nanay", qty: 15, unit: "ml", lot: {size: 50, price: 10} },
  ], date);
  for (const invalid of [
    [], [{ name: "Itlog", qty: 1, unit: "g" }], [{ name: "Itlog", qty: 0, unit: "pc" }],
    [{ name: "Sangkap ni Nanay", qty: 3, unit: "g" }],
    [{ name: "Itlog", qty: 2, unit: "pc" }, { name: "Itlog", qty: 1, unit: "pc" }],
  ]) assert.equal(savePersonalRecipe(home, "ginisang-upo", invalid, date), null);
  const restored = readHome({ getItem: key => key === HOUSEHOLD_KEY ? JSON.stringify(home) : null });
  assert.equal(restored.customIngredients["Sangkap ni Nanay"], "ml");
  assert.equal(restored.offers["Sangkap ni Nanay"][0].price, 10);
  assert.deepEqual(restored.personalRecipes, home.personalRecipes);
});

test("Avoidance suggestions preserve individual picks, overlapping groups and ingredients added to a personal recipe", () => {
  const reload = h => readHome({ getItem: key => key === HOUSEHOLD_KEY ? JSON.stringify(h) : null });
  const legacy = reload({ ...emptyHome(), avoided: ["Itlog"] });
  assert.deepEqual(legacy.avoided, ["Itlog"]);
  const preferences = { groups: ["soy", "wheat", "peanuts"], ingredients: legacy.avoided };
  const selected = reload({ ...legacy, avoidPreferences: preferences });
  assert.ok(selected.avoided.includes("Toyo") && selected.avoided.includes("Peanut butter"));
  const edited = savePersonalRecipe(selected, "sopas", [
    { name: "Peanuts", qty: 15, unit: "g" },
    { name: "Coconut milk", qty: 30, unit: "ml" },
    { name: "Whole milk", qty: 30, unit: "ml" },
    { name: "Unsalted butter", qty: 10, unit: "g" },
  ], date);
  assert.ok(edited.avoided.includes("Peanuts"));
  const remaining = { groups: ["wheat", "peanuts", "milk"], ingredients: ["Itlog"] };
  const reopened = reload({ ...edited, avoidPreferences: remaining, avoided: effectiveAvoided(remaining, kitchenIngredients(edited)) });
  assert.ok(reopened.avoided.includes("Toyo") && reopened.avoided.includes("Itlog") && reopened.avoided.includes("Peanuts"));
  assert.equal(reopened.avoided.includes("Coconut milk"), false);
  assert.ok(reopened.avoided.includes("Whole milk") && reopened.avoided.includes("Unsalted butter"));
  assert.deepEqual(reopened.avoidPreferences, remaining);
});

test("Whole-peso display helpers use local wording and preserve the underlying amounts", () => {
  const wholePesoWords = [
    [1, "piso"], [2, "dos"], [3, "tres"], [4, "4 pesos"], [5, "limang piso"],
    [6, "6 pesos"], [7, "7 pesos"], [8, "otso pesos"], [9, "9 pesos"], [10, "sampong piso"],
    [20, "bente"], [50, "singkwenta"], [100, "isang daan"],
  ];
  for (const [amount, words] of wholePesoWords) assert.equal(pesosForReason(amount * 100), words);
  for (const [cents, words] of [
    [0, "₱0"], [1, "wala pang piso"], [49, "wala pang piso"], [50, "piso"], [93, "piso"],
    [149, "piso"], [150, "dos"], [1999, "bente"], [14414, "₱144"], [100050, "₱1,001"],
  ]) assert.equal(pesosForReason(cents), words);
  assert.equal(pesos(14414), "₱144.14");
});

test("Tipid uses familiar nearby amounts while shopping totals round to the nearest peso", () => {
  for (const [cents, words] of [
    [93, "piso"], [1041, "sampong piso"], [1500, "₱15"], [1800, "halos bente"],
    [2000, "bente"], [2100, "mahigit bente"], [4600, "halos singkwenta pesos"],
    [5000, "singkwenta pesos"], [9100, "halos isang daan"], [10000, "isang daan"],
  ]) assert.equal(savingsForReason(cents), words);
  assert.equal(pesosForReason(9100), "₱91");
});

test("Rotation labels use the latest suggestion or cooking across months", () => {
  const h = emptyHome();
  h.days["2026-11-24"] = { featured: ["tortang-talong"], cooked: [] };
  h.days["2026-11-26"] = { featured: [], cooked: ["tortang-talong"] };
  assert.equal(rotationReturns(h, "2026-11-27").get("tortang-talong"), "2026-12-03");
  assert.equal(rotationReturns(h, "2026-12-03").has("tortang-talong"), false);
  assert.equal(recentIds(h, "2026-12-02").has("tortang-talong"), true);
});

test("No-match recovery identifies the budget, last cooking date, or missing price", () => {
  const h = emptyHome();
  const base = { ...calc(h), recipeId: "tortang-talong", cents: 500 };
  assert.deepEqual(dailyChoice([base], { ...h, cap: 400 }, date).stop, { kind: "budget", short: 100 });
  const previous = recordPick(h, "2026-11-25", base.recipeId);
  assert.deepEqual(dailyChoice([base], previous, date).stop, { kind: "rotation", available: "2026-12-02" });
  const unknown = { ...base, cents: null, rows: [{ ...base.rows[0], name: "Kalamansi", cents: null }] };
  assert.deepEqual(dailyChoice([unknown], h, date).stop, { kind: "price", ingredient: "Kalamansi" });
});

test("A bag check persists separately from quantities, cash and cooking", () => {
  const h = emptyHome();
  const started = beginTrip(h, date, calc(h), date);
  const key = started.active;
  const marked = markInBag(started, key, "Kalamansi", true);
  assert.deepEqual(marked.trips[key].inBag, ["Kalamansi"]);
  assert.deepEqual(marked.trips[key].paid, {});
  assert.deepEqual(marked.stock, started.stock);
  assert.equal(marked.trips[key].cooked, false);
  assert.deepEqual(beginTrip(marked, date, calc(h), date).trips[key].inBag, ["Kalamansi"]);
  assert.deepEqual(markInBag(marked, key, "Kalamansi", false).trips[key].inBag, []);
  const paid = buyRow(marked, key, "Kalamansi", 500);
  assert.equal(markInBag(paid, key, "Kalamansi", false), paid);
});

test("The cart keeps each dish's unpaid packs, including the remainder of partial purchases", () => {
  const h = emptyHome();
  const first = beginTrip(h, date, calc(h), date);
  const key = first.active;
  const second = beginTrip(first, date, { ...calc(h), recipeId: "second-dish", name: "Second dish" }, date);
  const otherKey = second.active;
  const tagged = markInBag(markInBag(second, key, "Kalamansi", true), otherKey, "Kalamansi", true);
  const group = (state, id) => cartGroup(id, state.trips[id], shoppingItems(state.trips[id]));
  const line = group(tagged, key).items[0];
  assert.deepEqual(line, { name: "Kalamansi", quantity: "3 pieces", cents: 500 });
  const partial = buyRow(tagged, key, "Kalamansi", 200, 1);
  assert.deepEqual(group(partial, key).items, [line]);
  const paid = buyRow(partial, key, "Kalamansi", 350, 2, 1);
  assert.deepEqual(group(paid, key).items, []);
  assert.deepEqual(group(paid, otherKey).items, [line]);
  assert.deepEqual(group(markInBag(paid, otherKey, "Kalamansi", false), otherKey).items, []);
});

test("Adding a recipe fills today's cart once and respects pantry stock, recipe edits and receipts", () => {
  const home = emptyHome();
  home.stock.Sibuyas = { qty: 1 };
  const basket = calc(home);
  const added = addRecipeToCart(home, date, basket, date);
  const key = added.active;
  assert.deepEqual(added.trips[key].inBag, ["Kalamansi"]);
  assert.deepEqual(added.trips[key].paid, {});
  assert.deepEqual(added.days, home.days);
  assert.equal(addRecipeToCart(added, date, basket, date), added);
  assert.deepEqual(recipeCartState(basket, added.trips[key]).missing, []);

  const emptyPantry = emptyHome();
  const expanded = calc(emptyPantry);
  const updated = addRecipeToCart(added, date, expanded, date);
  assert.deepEqual(updated.trips[key].inBag, ["Kalamansi", "Sibuyas"]);
  const fewer = addRecipeToCart(updated, date, basket, date);
  assert.deepEqual(fewer.trips[key].inBag, ["Kalamansi"]);
  assert.equal(fewer.trips[key].basket, basket);
  const partial = buyRow(markInBag(updated, key, "Kalamansi", false), key, "Kalamansi", 100, 1);
  const resumed = addRecipeToCart(partial, date, basket, date);
  assert.deepEqual(resumed.trips[key].paid, partial.trips[key].paid);
  assert.equal(resumed.trips[key].basket, partial.trips[key].basket);
  assert.deepEqual(cartGroup(key, resumed.trips[key], shoppingItems(resumed.trips[key])).items.map(i => i.name), ["Sibuyas", "Kalamansi"]);
  const paid = buyRow(resumed, key, "Kalamansi", 400, 2, 1);
  assert.deepEqual(recipeCartState(basket, paid.trips[key]).rows.map(row => row.name), ["Sibuyas"]);
  const unknown = { ...expanded, cents: null };
  assert.equal(addRecipeToCart(home, date, unknown, date), home);
});

test("Listahan selects only dishes with outstanding ingredients in today's cart", () => {
  const home = emptyHome();
  const saved = beginTrip(home, date, calc(home), date);
  const key = saved.active;
  const selected = markInBag(saved, key, "Kalamansi", true);
  assert.deepEqual(shoppingDishes(saved, date), []);
  assert.deepEqual(shoppingDishes(selected, "2026-11-27"), []);
  assert.deepEqual(shoppingDishes(selected, date).map(dish => dish.key), [key]);
  const cleared = markInBag(selected, key, "Kalamansi", false);
  assert.deepEqual(shoppingDishes(cleared, date), []);
  assert.ok(cleared.trips[key], "clearing the cart keeps its receipt");
  assert.deepEqual(shoppingDishes(buyRow(selected, key, "Kalamansi", 500), date), []);
});

test("Independent groceries survive reload, respect pack prices, and never select a dish", () => {
  const home = emptyHome();
  home.customIngredients["My spice"] = "g";
  home.offers.Sibuyas = [offer(2, 8), offer(1, 5)];
  const withOnion = setGroceryInCart(home, date, "Sibuyas", true);
  assert.equal(setGroceryInCart(withOnion, date, "Sibuyas", true), withOnion);
  const withSpice = setGroceryInCart(withOnion, date, "My spice", true);
  const restored = readHome({ getItem: key => key === HOUSEHOLD_KEY ? JSON.stringify(withSpice) : null });
  assert.deepEqual(shoppingDishes(restored, date), []);
  assert.deepEqual(restored.trips, {});
  assert.deepEqual(groceryCartGroup(restored, date, {}, date).items, [
    { name: "Sibuyas", quantity: "1 piece", cents: 500 },
    { name: "My spice", quantity: "250 g", cents: null },
  ]);
  assert.deepEqual(groceryCartGroup(restored, "2026-11-27", {}, date).items, []);
  assert.deepEqual(setGroceryInCart(restored, date, "Sibuyas", false).groceryCart[date], ["My spice"]);
});

test("Subtract portions before charging the local reference lots", () => {
  const h = emptyHome();
  h.stock.Kalamansi = { qty: 1 };
  const b = calc(h);
  assert.equal(b.cents, 1000);
  assert.deepEqual(
    b.rows.map((i) => [i.name, i.shortage, i.buy]),
    [
      ["Sibuyas", 1, 1],
      ["Kalamansi", 2, 3],
    ],
  );
  h.stock.Sibuyas = { qty: 1 };
  assert.equal(calc(h).cents, 500);
  h.stock.Kalamansi = { qty: 3 };
  assert.equal(calc(h).cents, 0);
});
test("Smallest checkout including mixed lots agrees with exhaustive enumeration", () => {
  const cases = [
    [offer(3, 5), offer(9, 12)],
    [offer(3, 5), offer(4, 6), offer(9, 15)],
    [offer(40, 13), offer(80, 24.3), offer(175, 31.05)],
  ];
  for (const choices of cases)
    for (const n of [1, 3, 4, 8, 9, 11, 14, 17, 62, 98]) {
      let best = Infinity;
      function enumerate(i, qty, cash) {
        if (qty >= n) {
          best = Math.min(best, Math.round(cash * 100));
          return;
        }
        if (i === choices.length) return;
        const o = choices[i];
        for (let j = 0; j <= Math.ceil((n - qty) / o.size); j++)
          enumerate(i + 1, qty + j * o.size, cash + j * o.price);
      }
      enumerate(0, 0, 0);
      const p = cheapestPurchase(n, choices);
      assert.equal(p.cents, best);
      assert.ok(p.buy >= n);
    }
  assert.equal(cheapestPurchase(4, [offer(3, 5)]).cents, 1000);
});
test("A scaled recipe, duplicate needs, optional garnishes and whole packs", () => {
  const h = emptyHome();
  const dish = {
    ...model,
    ingredients: [
      veg("Sibuyas", 1),
      veg("Kalamansi", 2),
      veg("Kalamansi", 1),
      { ...veg("Hotdog", 1), optional: true },
    ],
  };
  const b = calc(h, 2, dish);
  assert.equal(b.rows.length, 2);
  assert.equal(b.rows[1].qty, 6);
  assert.equal(b.cents, 2000);
  assert.ok(needsFor(dish, 1, ["Hotdog"]).some((i) => i.name === "Hotdog"));
  h.offers.Gata = [offer(225, 35.75)];
  h.offers.Mayonnaise = [offer(30, 11.3)];
  const g = calc(h, 1, r("ginataang-kalabasa"), { Squash: 60 });
  assert.equal(g.rows.find((x) => x.name === "Gata").cents, 3575);
  const mayo = { ...model, ingredients: [], pantryItems: [{ name: "Mayonnaise", amount: "1 tbsp" }] };
  assert.equal(calc(h, 1, mayo).cents, 1130);
  assert.equal(calc(h, 2, mayo).cents, 1130);
});
test("Fully owned unpriced chicken is eligible; any missing amount stays unknown", () => {
  const h = emptyHome(),
    dish = r("adobong-manok");
  for (const n of needsFor(dish, 1)) h.stock[n.name] = { qty: n.qty };
  assert.equal(calc(h, 1, dish).cents, 0);
  h.stock.Chicken.qty -= 1;
  assert.equal(calc(h, 1, dish).cents, null);
  h.offers.Chicken = [offer(250, 49.5)];
  assert.equal(calc(h, 1, dish).cents, 4950);
});
test("The week is a rolling seven Manila dates, with a stable ranking and hard exhaustion", () => {
  const h0 = emptyHome(),
    items = RECIPES.slice(0, 7).map((r, i) => ({
      recipeId: r.id,
      name: r.name,
      cents: 100 + i,
      rows: [],
      multiplier: 1,
    }));
  let h = h0;
  const picks = [];
  for (let d = 0; d < 8; d++) {
    const current = new Date(Date.UTC(2026, 10, 30 + d)).toISOString().slice(0, 10);
    const result = dailyChoice(items, h, current),
      again = dailyChoice([...items].reverse(), h, current);
    assert.equal(result.pick.recipeId, again.pick.recipeId);
    picks.push(result.pick.recipeId);
    h = recordPick(h, current, result.pick.recipeId);
    assert.equal(dailyChoice(items, h, current).pick.recipeId, result.pick.recipeId);
  }
  assert.equal(new Set(picks.slice(0, 7)).size, 7);
  assert.equal(picks[0], picks[7]);
  assert.equal(manilaDay(new Date("2026-11-29T15:59:59Z")), "2026-11-29");
  assert.equal(manilaDay(new Date("2026-11-29T16:00:00Z")), "2026-11-30");
  const past = recordPick(h0, date, items[0].recipeId);
  assert.equal(dailyChoice(items.slice(0, 1), past, "2026-11-27").pick, undefined);
  assert.ok(dailyChoice(items, past, "2026-12-04").pick);
  const capped = { ...h0, cap: 99 };
  assert.equal(dailyChoice(items, capped, date).pick, undefined);
  assert.equal(dailyChoice(items, capped, date).ranked[0].cents, 100);
});
test("Viewing is pure; chosen swaps, cooked dishes and the original headline count tomorrow", () => {
  const h = emptyHome(),
    items = RECIPES.slice(0, 3).map((r, i) => ({
      recipeId: r.id,
      name: r.name,
      cents: 100 + i,
      rows: [],
      multiplier: 1,
    }));
  const a = dailyChoice(items, h, date);
  assert.deepEqual(h.days, {});
  const first = recordPick(h, date, a.pick.recipeId),
    swapped = recordPick(first, date, items[1].recipeId, "chosen");
  assert.equal(dailyChoice(items, swapped, date).pick.recipeId, items[1].recipeId);
  const tomorrow = dailyChoice(items, swapped, "2026-11-27");
  assert.equal(tomorrow.pick.recipeId, items[2].recipeId);
});
test("Adding Malunggay can reorder prices while today's edited Tinola stays selected after reload", () => {
  const tinola = r("tinolang-manok"), upo = r("ginisang-upo");
  const home = emptyHome();
  for (const dish of [tinola, upo]) {
    for (const need of needsFor(dish, 1)) {
      if (need.name !== "Upo") home.stock[need.name] = { qty: Math.max(home.stock[need.name]?.qty ?? 0, need.qty) };
    }
  }
  home.offers.Upo = [offer(1, 10)];
  const rank = (h) => dailyChoice(
    [tinola, upo].map((dish) => costBasket(dish, 1, h, {}, date, h.extras[dish.id], date)), h, date,
  );
  const reload = (h) => readHome({ getItem: (key) => key === HOUSEHOLD_KEY ? JSON.stringify(h) : null });
  assert.equal(rank(home).pick.recipeId, tinola.id);

  const edited = { ...home, extras: { [tinola.id]: ["Malunggay"] } };
  assert.equal(rank(edited).pick.recipeId, upo.id);
  const saved = recordPick(edited, date, tinola.id, "chosen");
  const result = rank(reload(saved));
  assert.equal(result.eligible[0].recipeId, upo.id);
  assert.equal(result.pick.recipeId, tinola.id);
  assert.equal(result.pick.cents, 2000);
  assert.equal(rank({ ...saved, cap: 1000 }).pick.recipeId, upo.id);
  assert.equal(rank({ ...saved, avoided: ["Malunggay"] }).pick.recipeId, upo.id);

  const legacy = { ...saved.days[date], selection: { id: tinola.id, key: "old basket prices" } };
  assert.equal(rank(reload({ ...saved, days: { [date]: legacy } })).pick.recipeId, tinola.id);
  assert.equal(rank(recordPick(saved, date, upo.id)).pick.recipeId, tinola.id);
  assert.equal(rank(recordPick(saved, date, upo.id, "chosen")).pick.recipeId, upo.id);
});
test("The daily eight keep their order and live prices across pantry edits and reload, and refresh on the next Manila date", () => {
  const baskets = RECIPES.slice(0, 12).map((recipe, i) => ({
    recipeId: recipe.id, name: recipe.name, cents: 100 + i, rows: [],
  }));
  const ids = (items) => items.map((basket) => basket.recipeId);
  const first = recordDailyMenu(emptyHome(), date, () => baskets);
  const original = ids(baskets.slice(0, 8));
  assert.deepEqual(first.days[date].menu, original);
  const saved = readHome({ getItem: (key) => key === HOUSEHOLD_KEY ? JSON.stringify(first) : null });
  const repriced = baskets.map((basket, i) => ({
    ...basket, cents: i === 0 ? null : 200 - i, rows: [{ name: basket.name, owned: 1 }],
  })).reverse();
  const result = dailyMenu(repriced, saved, date);
  assert.deepEqual(ids(result.menu), original);
  assert.equal(result.pick.cents, null);
  assert.equal(result.menu[1].cents, 199);
  assert.equal(result.menu[1].rows[0].owned, 1);
  assert.equal(recordDailyMenu(saved, date, () => repriced), saved);
  const chosen = recordPick(saved, date, original[4], "chosen");
  assert.deepEqual(ids(dailyMenu(repriced, chosen, date).menu), [original[4], ...original.filter((id) => id !== original[4])]);
  assert.deepEqual(chosen.days[date].menu, original);
  const nextDay = manilaDay(new Date(date + "T16:00:00Z"));
  const tomorrow = recordDailyMenu(chosen, nextDay, () => repriced);
  assert.deepEqual(tomorrow.days[date].menu, original);
  assert.equal(tomorrow.days[nextDay].menu.length, 8);
  assert.equal(tomorrow.days[nextDay].menu[0], baskets[11].recipeId);
  assert.ok(!tomorrow.days[nextDay].menu.includes(original[4]));
});

test("Daily menus honor existing choices, exclusions and short eligible lists without pulling in substitutes", () => {
  const baskets = RECIPES.slice(0, 10).map((recipe, i) => ({
    recipeId: recipe.id, name: recipe.name, cents: i + 5, rows: [{ name: i === 0 ? "Pork" : "Asin" }],
  }));
  const legacy = recordPick(emptyHome(), date, baskets[9].recipeId, "chosen");
  const fixed = recordDailyMenu(legacy, date, () => baskets);
  assert.equal(fixed.days[date].menu[0], baskets[9].recipeId);
  const avoided = { ...fixed, avoided: ["Pork"] };
  assert.deepEqual(dailyMenu(baskets, avoided, date).menu.map((b) => b.recipeId),
    fixed.days[date].menu.filter((id) => id !== baskets[0].recipeId));
  assert.equal(dailyMenu(baskets, { ...fixed, avoided: ["Pork", "Asin"] }, date).stop.kind, "preferences");
  assert.deepEqual(dailyMenu(baskets, { ...fixed, cap: 1 }, date).menu.map((b) => b.recipeId), fixed.days[date].menu);
  const capped = { ...emptyHome(), cap: 6 };
  assert.equal(recordDailyMenu(capped, date, () => baskets).days[date].menu.length, 2);
  const tooLow = { ...capped, cap: 1 };
  assert.equal(recordDailyMenu(tooLow, date, () => baskets), tooLow);
});

test("Opening the fridge first preserves the pre-edit pantry until the day's market prices arrive", () => {
  const today = manilaDay();
  const previous = emptyHome();
  const stocked = keepOpeningStock(previous, { ...previous, stock: { Chicken: { qty: 500 } } }, today);
  const reloaded = readHome({ getItem: (key) => key === HOUSEHOLD_KEY ? JSON.stringify(stocked) : null });
  const price = (h) => RECIPES.slice(0, 10).map((recipe, i) => ({
    recipeId: recipe.id, name: recipe.name, cents: h.stock.Chicken ? 20 - i : 5 + i, rows: [],
  }));
  const menu = recordDailyMenu(reloaded, today, price);
  assert.deepEqual(menu.days[today].menu, recordDailyMenu(previous, today, price).days[today].menu);
  assert.equal(menu.stock.Chicken.qty, 500);
  assert.equal(dailyMenu(price(menu), menu, today).pick.cents, 20);
  assert.ok(!("openingStock" in menu.days[today]));
});
test("Confirming purchase and cooking twice leaves exactly one extra kalamansi", () => {
  let h = emptyHome();
  h.stock.Sibuyas = { qty: 1 };
  h.stock.Kalamansi = { qty: 1 };
  h = beginTrip(h, date, calc(h), date);
  const key = h.active;
  assert.equal(finishCooking(h, key, date), h);
  h = buyRow(h, key, "Kalamansi", 450);
  assert.equal(h.stock.Kalamansi.qty, 4);
  assert.equal(h.trips[key].paid.Kalamansi, 450);
  assert.equal(buyRow(h, key, "Kalamansi", 500), h);
  h = finishCooking(h, key, date);
  assert.equal(h.stock.Kalamansi.qty, 1);
  assert.equal(h.stock.Sibuyas, undefined);
  assert.equal(finishCooking(h, key, date), h);
  assert.ok(recentIds(h, "2026-11-27").has("sample"));
});
test("A recent dish is excluded from recommendations even when the cook deliberately repeats it from the catalog", () => {
  const yesterday = "2026-11-25",
    tomorrow = "2026-11-27";
  let h = emptyHome();
  h.days[yesterday] = { featured: [], cooked: [model.id] };
  h.stock = { Sibuyas: { qty: 2 }, Kalamansi: { qty: 6 } };
  const basket = calc(h);
  assert.equal(dailyChoice([basket], h, date).pick, undefined);
  h = beginTrip(h, date, basket, date);
  assert.equal(h.days[date], undefined);
  h = finishCooking(h, h.active, date);
  assert.deepEqual(h.days[date], { featured: [], cooked: [model.id] });
  assert.equal(h.stock.Kalamansi.qty, 3);
  assert.equal(finishCooking(h, h.active, date), h);
  assert.equal(dailyChoice([calc(h)], h, tomorrow).pick, undefined);
});

test("Legacy checkmarks keep their serving limit, and personal offers only apply in their own market", () => {
  const saved = new Map([
    ["anoulam.pantry.v1", '["Kalamansi","Sibuyas"]'],
    ["anoulam.servings.v1", "1-3"],
  ]);
  const h = readHome({ getItem: (k) => saved.get(k) ?? null });
  assert.equal(calc(h).cents, 0);
  assert.ok(calc(h, 2).cents > 0);
  h.stock = {};
  h.offers.Kalamansi = [{ ...offer(3, 4), market: "Sampaloc" }];
  assert.equal(calc(h).cents, 1000);
  h.marketName = "Sampaloc";
  assert.equal(calc(h).cents, 900);
  saved.set(HOUSEHOLD_KEY, JSON.stringify(h));
  assert.equal(calc(readHome({ getItem: (k) => saved.get(k) ?? null })).cents, 900);
});
test("DA November column, species, comparable cuts and date-specific sizing", () => {
  const rows = parseDAPriceIndex(
    "CORN PRODUCTS\nCorn Grits (Yellow, Feed Grade)\nNo. 14\nParticle size from 1.20 mm to 1.41\nmm, passed through US Sieve No. 14\n46.50\nCHICKEN\nLeg Quarter, Imported Frozen 183.75\nWings (Pakpak), Unbranded Fresh or Chilled 221.32\nPORK\nChop, Imported Frozen 244.25\nDUCK\nLeg Quarter, Imported Frozen 22.00\nEGG\nChicken Egg (White, Medium) 56-60 grams/pc 8.20",
  );
  assert.equal(rows.length, 6);
  assert.equal(rows[0].price, 46.5);
  assert.match(rows[0].specification, /1\.20 mm/);
  assert.deepEqual(buildPriceMap(["Chicken Leg Quarter", "Chicken Wing", "Pork Chop"], rows), {
    "Chicken Leg Quarter": 183.75,
    "Chicken Wing": 221.32,
    "Pork Chop": 244.25,
  });
});

test("A flattened meat section is detected, and the printed headings recover the cheapest matching cut", () => {
  const imported = [
    { name: "Picnic Shoulder (Kasim) Imported Frozen", category: "poultry" },
    { name: "Leg Quarter Imported Frozen", category: "poultry" },
  ];
  assert.equal(hasMixedMeatSections(imported), true);
  assert.equal(hasMixedMeatSections([{ name: "Leg Quarter Imported Frozen", category: "poultry" }]), false);

  const rows = parseDAPriceIndex([
    "LIVESTOCK & POULTRY PRODUCTS", "PORK",
    "Picnic Shoulder (Kasim), Local Fresh or Chilled 310.30",
    "Picnic Shoulder (Kasim), Imported Frozen 257.43",
    "POULTRY PRODUCTS", "CHICKEN",
    "Breast (Pecho), Unbranded Fresh or Chilled, Unbranded 217.73",
    "Page 7 of 12", "COMMODITY SPECIFICATION", "PREVAILING RETAIL", "PRICE PER UNIT", "(P/UNIT)",
    "Breast (Pecho), Imported Frozen 210.00",
    "Leg Quarter, Imported Frozen 193.21", "DUCK", "Leg Quarter, Frozen 99.00",
  ].join("\n"));
  assert.equal(hasMixedMeatSections(rows), false);
  assert.equal(rows.find((row) => row.price === 210).name, "Chicken Breast (Pecho) Imported Frozen");
  assert.equal(rows.find((row) => row.price === 257.43).category, "pork");
  assert.deepEqual(buildPriceMap(["Chicken Breast", "Chicken Leg Quarter", "Pork Picnic Shoulder (Kasim)", "Pork Chop"], rows), {
    "Chicken Breast": 210, "Chicken Leg Quarter": 193.21, "Pork Picnic Shoulder (Kasim)": 257.43,
  });
});

test("A DA oil price stays attached to the bottle a shopper can buy", () => {
  const row = (name, specification, price) => ({ name, specification, category: "other", price });
  const small = row("Cooking Oil (Palm) 350 ml/bottle", "", 39.21);
  const large = row("Cooking Oil (Palm)", "1 Liter/bottle", 103.3);
  const ambiguous = row("Cooking Oil (Palm)", "", 12);
  const otherSize = row("Cooking Oil (Palm) 0.1L", "", 8);
  const prices = buildHouseholdMarket([small, large, ambiguous, otherSize]);
  const oil = { name: "Mantika", unit: "ml" };
  const official = offersFor(oil, emptyHome(), prices, date).filter((o) => o.source.startsWith("DA "));
  assert.deepEqual(
    official.map((o) => [o.size, o.price]),
    [
      [350, 39.21],
      [1000, 103.3],
    ],
  );
  assert.equal(cheapestPurchase(1000, official).cents, 10330);
  assert.equal(buildHouseholdMarket([small])["Cooking Oil (Palm) 1 L"], undefined);
  assert.equal(
    buildHouseholdMarket([row("Chicken Egg (White, Small)", "48 g/pc", 6.5)])["Chicken Egg (White Medium)"],
    undefined,
  );
  assert.equal(buildHouseholdMarket([ambiguous, otherSize])["Cooking Oil (Palm) 1 L"], undefined);
});

test("Partial purchases can be completed, and stale double clicks cannot add a second pack", () => {
  let h = emptyHome();
  h.stock.Sibuyas = { qty: 1 };
  h.stock.Kalamansi = { qty: 1 };
  h = beginTrip(h, date, calc(h), date);
  const key = h.active;
  h = buyRow(h, key, "Kalamansi", 150, 1, 0);
  assert.equal(h.stock.Kalamansi.qty, 2);
  assert.equal(buyRow(h, key, "Kalamansi", 150, 1, 0), h);
  assert.equal(finishCooking(h, key, date), h);
  h = buyRow(h, key, "Kalamansi", 350, 2, 1);
  assert.equal(h.trips[key].paid.Kalamansi, 500);
  h = finishCooking(h, key, date);
  assert.equal(h.stock.Kalamansi.qty, 1);
});
test("Expired stock cannot enter a zero basket; a newer pack retains its usable balance", () => {
  let h = emptyHome();
  h.stock.Sibuyas = { qty: 1 };
  h.stock.Kalamansi = { qty: 1, useBy: date };
  const dish = calc(h);
  h = beginTrip(h, date, dish, date);
  h = buyRow(h, h.active, "Kalamansi", 500);
  const tomorrow = costBasket(model, 1, h, {}, date, [], "2026-11-27");
  assert.equal(tomorrow.rows[1].owned, 3);
  assert.equal(tomorrow.cents, 0);
  const doubled = costBasket(model, 2, h, {}, date, [], "2026-11-27");
  assert.equal(doubled.rows[1].owned, 3);
});
test("Rice is explicit and independently costed", () => {
  const h = emptyHome();
  h.riceGrams = 200;
  let b = calc(h, 1, model, { "Regular Milled": 48 });
  const rice = b.rows.find((row) => row.name === "Bigas");
  assert.equal(rice.buy, 250);
  assert.equal(rice.cents, 1200);
  h.stock.Bigas = { qty: 200 };
  assert.equal(calc(h, 1, model, { "Regular Milled": 48 }).cents, 1000);
});
test("Chicken Inasal can join the daily eight without basting oil, and either oil is opt-in", () => {
  const h = emptyHome(), dish = r("chicken-inasal");
  const prices = Object.fromEntries(RECIPE_DA_KEYS.map((key) => [key, 100]));
  const base = calc(h, 1, dish, prices);
  assert.ok(base.cents > 0);
  assert.ok(optionalNames(dish).includes("Atsuete oil"));
  assert.ok(!base.rows.some(row => row.name === "Atsuete oil" || row.name === "Atsuete powder"));
  const stocked = { ...h, stock: Object.fromEntries(base.rows.map(row => [row.name, { qty: row.qty }])) };
  const catalog = RECIPES.map(recipe => calc(stocked, 1, recipe, prices));
  const menu = dailyMenu(catalog, stocked, date).menu;
  assert.equal(menu.length, 8);
  assert.ok(menu.some(basket => basket.recipeId === dish.id));
  const selected = costBasket(dish, 1, h, prices, date, ["Atsuete oil"]);
  assert.equal(selected.cents, null);
  assert.ok(selected.rows.some(row => row.name === "Atsuete oil" && row.cents === null));
  h.mixAnnatto = true;
  const b = calc(h, 1, dish, prices);
  assert.ok(b.cents > 0);
  assert.ok(b.rows.some((x) => x.name === "Atsuete powder"));
  assert.match(cookingSteps(dish, b)[0], /ihalo ang atsuete powder/);
});
test("Seven-day shopping combines requirements before pack rounding and leaves the real household untouched", () => {
  const h = emptyHome(),
    prices = Object.fromEntries(RECIPE_DA_KEYS.map((k) => [k, 100]));
  const start = JSON.stringify(h),
    p = previewWeek(h, date, prices, date, 7, true);
  assert.equal(p.days.length, 7);
  assert.equal(p.trips.length, 1);
  assert.equal(new Set(p.days.map((d) => d.id)).size, 7);
  const needed = new Map();
  for (const day of p.days)
    for (const n of day.needs) {
      const old = needed.get(n.name);
      needed.set(n.name, { ...n, qty: (old?.qty || 0) + n.qty });
    }
  let expected = 0;
  for (const n of needed.values()) expected += cheapestPurchase(n.qty, offersFor(n, h, prices, date)).cents;
  assert.equal(p.trips[0].cents, expected);
  assert.equal(JSON.stringify(h), start);
});

test("Cooking measures stay separate from the quantity bought, even on an older saved list", () => {
  const recipe = r("tortang-talong");
  for (const [multiplier, amount] of [
    [1, "½ kutsarita"],
    [2, "1 kutsarita"],
  ]) {
    const row = costBasket(recipe, multiplier, emptyHome(), {}, date).rows.find(
      (item) => item.name === "Asin",
    );
    assert.equal(cookingAmount(recipe, row, multiplier), amount);
    assert.equal(purchaseAmount(row.purchases[0], row.unit), "1 × 250 g");
    assert.equal(cookingAmount(recipe, { ...row, qty: 5 }, multiplier), "5 g");
  }
  const marketLot = { count: 8, offer: { size: 50, perKg: 100 } };
  assert.equal(purchaseAmount(marketLot, "g"), "400 g sa timbang");
});

test("An exact pantry edit overrides an old enough flag and preserves only usable dated stock", () => {
  let h = emptyHome();
  h.stock.Talong = { qty: 50, enough: 2, useBy: date };
  h = setRecipeStock(h, "Talong", 200, date);
  assert.deepEqual(h.stock.Talong, { qty: 200, useBy: date, datedQty: 50 });
  h = setRecipeStock(h, "Talong", 100, "2026-11-27", true);
  assert.deepEqual(h.stock.Talong, { qty: 150 });
  h = setRecipeStock(h, "Talong", 0, "2026-11-27");
  assert.equal(h.stock.Talong, undefined);
});

test("Unchecking recipe stock restores measured quantities after a reload and respects their expiry", () => {
  const row = { name: "Kamatis", qty: 100, unit: "g", section: "Gulay" };
  const home = emptyHome();
  home.stock.Kamatis = { qty: 40, useBy: date };
  const checked = setChecklistStock(home, row, date, true);
  assert.deepEqual(checked.stock.Kamatis, { qty: 100, useBy: date, datedQty: 40, checklistQty: 60 });
  assert.equal(setChecklistStock(checked, row, date, true), checked);
  const reloaded = readHome({ getItem: () => JSON.stringify(checked) });
  assert.equal(setRecipeStock(reloaded, row.name, row.qty, date, true), reloaded);
  assert.equal(setRecipeStock(reloaded, row.name, row.qty / 2, date, true), reloaded);
  assert.deepEqual(setChecklistStock(reloaded, row, date, false).stock.Kamatis, { qty: 40, useBy: date, datedQty: 40 });
  assert.equal(setChecklistStock(reloaded, row, "2026-11-27", false).stock.Kamatis, undefined);
  const measured = setRecipeStock(reloaded, row.name, 200, date);
  assert.equal(setChecklistStock(measured, row, date, false), measured);
});

test("An exact purchase only unlocks individually affordable meals with enough pieces and no weekly repeat", () => {
  const home = emptyHome();
  const variant = (id, qty) => ({ ...model, id, name: id, ingredients: [veg("Kalamansi", qty)] });
  const baskets = [
    calc(home, 1, variant("two", 2)),
    calc(home, 1, variant("four", 4)),
    calc(home, 1, variant("recent", 1)),
  ];
  home.days["2026-11-25"] = { featured: ["recent"], cooked: [] };
  const choices = () => onePurchaseChoices(dailyChoice(baskets, home, date).eligible);
  assert.deepEqual(
    choices().map((c) => [c.row.buy, c.row.cents, c.dishes.map((b) => b.recipeId).sort()]),
    [
      [3, 500, ["two"]],
      [6, 1000, ["four", "two"]],
    ],
  );
  home.cap = 500;
  assert.deepEqual(
    choices().map((c) => c.row.buy),
    [3],
  );
  home.avoided = ["Kalamansi"];
  assert.deepEqual(choices(), []);
});

test("Curated variants cost the actual purchase, change cooking instructions and keep the original rotation ID", () => {
  const recipe = r("sopas"),
    home = emptyHome();
  for (const n of needsFor(recipe, 1)) if (n.name !== "Margarine") home.stock[n.name] = { qty: n.qty };
  home.offers.Margarine = [offer(30, 10)];
  home.stock.Mantika = { qty: 20 };
  const original = calc(home, 1, recipe);
  assert.equal(original.cents, 1000);
  home.swaps[recipe.id] = "sopas-mantika";
  const alternative = calc(home, 1, recipe);
  assert.equal(alternative.cents, 0);
  assert.equal(alternative.rows.find((n) => n.name === "Mantika").qty, 15);
  assert.ok(cookingSteps(recipe, alternative).join(" ").includes("mantika"));
  assert.doesNotMatch(cookingSteps(recipe, alternative).join(" "), /margarine/i);
  assert.equal(
    RECIPES.find((n) => n.id === recipe.id),
    recipe,
  );
  const trip = beginTrip(home, date, alternative, date);
  const cooked = finishCooking(trip, trip.active, date);
  assert.equal(cooked.stock.Mantika.qty, 5);
  assert.equal(dailyChoice([alternative], cooked, "2026-11-27").pick, undefined);
  for (const s of swaps)
    for (const id of s.recipes) {
      const full = costBasket(r(id), 1, { ...emptyHome(), swaps: { [id]: s.id } }, {}, date);
      assert.ok(
        full.rows.some((row) => row.name === s.to),
        id,
      );
      assert.ok(!full.rows.some((row) => row.name === s.from), id);
      const directions = cookingSteps(r(id), full).join(" ").toLowerCase();
      assert.ok(directions.includes(s.to.toLowerCase()), id + " should explain the replacement");
      assert.ok(!directions.includes(s.from.toLowerCase()), id + " should omit the replaced ingredient");
    }
});

test("Saving a paid lot is opt-in, atomic, scoped to the market and changes the next basket", () => {
  let home = beginTrip(emptyHome(), date, calc(emptyHome()), date);
  const key = home.active;
  const justPaid = buyRow(home, key, "Kalamansi", 450, 3, 0, date);
  assert.equal(justPaid.offers.Kalamansi, undefined);
  home = buyRow(home, key, "Kalamansi", 450, 3, 0, date, true);
  assert.equal(home.trips[key].savedQuotes.Kalamansi.price, 4.5);
  assert.equal(home.stock.Kalamansi.qty, 3);
  assert.equal(buyRow(home, key, "Kalamansi", 450, 3, 0, date, true), home);
  assert.equal(calc({ ...home, stock: {} }).cents, 950);
  assert.equal(calc({ ...home, stock: {}, region: "davao" }).cents, 1000);
  const gift = buyRow(
    beginTrip(emptyHome(), date, calc(emptyHome()), date),
    key,
    "Kalamansi",
    0,
    3,
    0,
    date,
    true,
  );
  assert.equal(gift.offers.Kalamansi, undefined);
});

test("A target is the whole checkout for enough units; references and aliases are item-specific", () => {
  const h = emptyHome(),
    n = ingredients.get("Kalamansi");
  h.targets.Kalamansi = { qty: 4, cents: 500, market: h.marketName, region: h.region };
  assert.equal(targetPrice(h, n, {}, date).met, false);
  h.stock.Kalamansi = { qty: 20 };
  assert.equal(targetPrice(h, n, {}, date).purchase.cents, 1000);
  h.targets.Kalamansi.cents = 1000;
  assert.ok(targetPrice(h, n, {}, date).met);
  assert.equal(targetPrice({ ...h, marketName: "Iba" }, n, {}, date), null);
  assert.ok(matchesIngredient(ingredients.get("Sibuyas"), "onion"));
  assert.ok(matchesIngredient(ingredients.get("Repolyo"), "cabbage"));
  assert.deepEqual(
    ingredientLinksForRecord({
      name: "Eggplant",
      category: "lowland-vegetables",
      specification: "",
      price: 80,
    }),
    ["Talong"],
  );
  assert.deepEqual(
    ingredientLinksForRecord(
      { name: "Pechay Baguio Local", category: "highland-vegetables", specification: "", price: 80 },
      { "Native Pechay": 80 },
    ),
    [],
  );
  assert.deepEqual(
    ingredientLinksForRecord(
      { name: "Eggplant", category: "lowland-vegetables", specification: "", price: 100 },
      { Eggplant: 80 },
    ),
    [],
  );
  assert.deepEqual(
    ingredientLinksForRecord({
      name: "Chicken Egg (White Large)",
      category: "eggs",
      specification: "",
      price: 10,
    }),
    [],
  );
});

test("Regional reports preserve the DA observation date and independently verify product and unit", () => {
  const data = {
    items: [
      { id: "itlog-medium", unit: "pc" },
      { id: "talong", unit: "kg" },
      { id: "kamatis", unit: "pc" },
      { id: "manok-buo", unit: "kg" },
    ],
    regions: [
      {
        slug: "davao",
        da_date: "2026-11-24",
        prices: { "itlog-medium": 8, talong: 100, kamatis: 10, "manok-buo": 160 },
      },
    ],
  };
  const market = regionalMarket(data, "davao");
  assert.deepEqual(market, {
    region: "davao",
    date: "2026-11-24",
    prices: { "Chicken Egg (White Medium)": 8, Eggplant: 100 },
  });
  assert.equal(regionalMarket(data, "car"), null);
  const h = { ...emptyHome(), region: "davao" };
  const quotes = offersFor(ingredients.get("Talong"), h, market.prices, market.date);
  assert.match(quotes[0].source, /Davao Region.*AnoMura/);
  assert.equal(quotes[0].date, "2026-11-24");
  assert.deepEqual(offersFor(ingredients.get("Chicken"), h, market.prices, market.date), []);
});

test("Replacing a dinner and pricing a side recomputes later meals and whole shopping lots without consuming stock", () => {
  const h = emptyHome(),
    prices = Object.fromEntries(RECIPE_DA_KEYS.map((k) => [k, k.includes("Egg") ? 8 : 100]));
  const make = () => previewWeek(h, date, prices, date, 3, false);
  const original = make(),
    future = original.days[1];
  const alternate = future.options.find((o) => o.id !== future.id);
  h.planChoices[future.date] = alternate.id;
  h.planSides[future.date] = "kamatis";
  const before = JSON.stringify(h),
    plan = make();
  assert.equal(JSON.stringify(h), before);
  assert.equal(plan.days[1].id, alternate.id);
  assert.equal(new Set(plan.days.map((d) => d.id)).size, 7);
  const side = plan.days[1].needs.find((n) => n.name === "Kamatis");
  assert.equal(side.qty, 150 + (needsFor(r(alternate.id), 1).find((n) => n.name === "Kamatis")?.qty || 0));
  assert.ok(
    plan.trips.some((t) =>
      t.rows.some((row) => row.name === "Kamatis" && row.dishes.includes(plan.days[1].name)),
    ),
  );
  h.avoided = ["Kamatis"];
  assert.equal(make().stoppedDate, future.date);
  const restored = readHome({ getItem: () => before });
  assert.deepEqual(restored.planChoices, h.planChoices);
  assert.deepEqual(restored.planSides, h.planSides);
});

test("Use-soon stock explains a tie and cannot outrank a cheaper purchase", () => {
  const h = emptyHome();
  h.stock.Sibuyas = { qty: 1, useBy: "2026-11-27", datedQty: 1 };
  const later = { ...model, id: "later", name: "A later pick", ingredients: [veg("Kalamansi", 3)] };
  const soon = calc(h),
    other = calc(h, 1, later);
  assert.deepEqual(
    expiringRows(soon, h, date).map((row) => row.name),
    ["Sibuyas"],
  );
  assert.equal(dailyChoice([other, soon], h, date).pick.recipeId, soon.recipeId);
  h.stock.Kalamansi = { qty: 3 };
  const free = calc(h, 1, later);
  assert.equal(dailyChoice([free, soon], h, date).pick.recipeId, "later");
  assert.equal(expiringRows(soon, h, "2026-11-28").length, 0);
});
test("checkout lists each cart line once, with matching estimates and no dish headings, including pending prices", () => {
  const onion = { name: "Sibuyas", quantity: "2 pieces", cents: 1050 };
  const groups = [
    { key: "d", name: "Sopas", items: [onion, { name: "Carrots", quantity: "250g", cents: 1999 }] },
    { key: "e", name: "Empty dish", items: [] },
    { key: "g", name: "Individual groceries", items: [onion, { name: "Fresh herbs", quantity: "1 bunch", cents: null }] },
  ];
  const receipt = marketReceipt(groups, "2026-12-03");
  assert.equal(receipt.count, 4);
  assert.equal(receipt.label, "Known subtotal");
  assert.equal(receipt.total, "₱40.99");
  assert.deepEqual(receipt.items.map(item => item.name), ["Sibuyas", "Carrots", "Sibuyas", "Fresh herbs"]);
  assert.equal(new Set(receipt.items.map(item => item.key)).size, 4);
  const text = receiptText(receipt);
  assert.doesNotMatch(text, /Sopas|Empty dish|Individual groceries|Listahan sa palengke|vercel\.app/);
  assert.equal(text.split("Sibuyas (2 pieces) · ₱10.50").length - 1, 2);
  assert.ok(text.includes("Carrots (250 g) · ₱19.99") && text.includes("Fresh herbs (1 bunch) · Price needed"));
  assert.ok(text.includes("Known subtotal · ₱40.99\n1 item still needs a price."));
  assert.equal(marketReceipt([groups[0]], receipt.day).label, "Estimated total");
  assert.equal(marketReceipt([{ ...groups[2], items: [groups[2].items[1]] }], receipt.day).total, "Pending prices");
});
