import test from "node:test";
import assert from "node:assert/strict";
import { matchedOffers, packSize } from "./shopsuki-matches.mjs";
import { cheapestPurchase } from "../lib/purchase.ts";
import { isShopSukiOffer } from "../lib/shopsuki.ts";

const listing = (title, price, id, fields = {}) => ({
  title, productTitle: title, type: "Creams", price, available: true,
  handle: "test-pack-" + id, variantId: String(id), ...fields,
});

test("recognize current and saved ShopSuki quotes while keeping household quotes separate", () => {
  assert.equal(isShopSukiOffer({ source: "ShopSuki (General Santos)", retailer: "ShopSuki (General Santos)" }), true);
  assert.equal(isShopSukiOffer({ source: "ShopSuki" }), true);
  assert.equal(isShopSukiOffer({ source: "ShopSuki", market: "NCR" }), false);
  assert.equal(isShopSukiOffer({ source: "DA Bantay Presyo" }), false);
});

test("compare the cash for complete packs across brands, quantities and remaining pantry needs", () => {
  const offers = matchedOffers([
    listing("Brand A Evaporada 140ml", 20.80, 1),
    listing("Brand B Evaporada 140ml", 21.50, 2),
    listing("Brand C Evaporada 370ml", 32.90, 3),
    listing("Brand D Evaporada 1L", 98.90, 4),
    listing("Sold out Evaporada 140ml", 6, 5, { available: false }),
    listing("Unknown stock Evaporada 140ml", 5, 6, { available: null }),
    listing("Evaporada 140g", 4, 7),
    listing("Evaporada 140ml", 3, 8, { type: "Biscuits" }),
    listing("Chocolate Evaporada 140ml", 2, 9),
  ])["Evaporated milk"];
  assert.equal(offers.length, 3);
  assert.equal(cheapestPurchase(140, offers).cents, 2080);
  assert.equal(cheapestPurchase(280, offers).cents, 3290);
  const combo = cheapestPurchase(500, offers);
  assert.equal(combo.cents, 5370);
  assert.equal(combo.buy, 510);
});

test("read net weight, variant sizes, multipacks and retailer-documented sheet counts", () => {
  const size = (title, unit, extra = {}) => packSize({ productTitle: title, ...extra }, unit);
  assert.equal(size("Brown Sugar 1/2kg", "g"), 500);
  assert.equal(size("Vegetable oil 1½L", "ml"), 1500);
  assert.equal(size("Brown sugar 1 1/2kg", "g"), 1500);
  assert.equal(size("3 x 140ml", "ml"), 420);
  assert.equal(size("Evaporada 360ml x 3’s", "ml"), 1080);
  assert.equal(size("Sachet 7g x 50's", "g"), 350);
  assert.equal(size("1,000 ml", "ml"), 1000);
  assert.equal(size("Oil", "ml", { option: "1L" }), 1000);
  assert.equal(size("Cane Vinegar 1gal", "ml"), 3785);
  assert.equal(size("Margarine 30g 10 + 2 Sachets", "g"), 360);
  assert.equal(size("Wrappers 200g", "pc"), null);
  assert.equal(size("Wrappers 200g", "pc", { piecesPerPack: 35 }), 35);
  assert.equal(size("Tanglad Packed 5's", "pc"), 5);
  assert.equal(size("Two sizes 30g / 60g", "g"), null);
  assert.equal(size("Can 140ml", "ml", { option: "6 pack" }), null);
});

test("assorted bottles and sweetened peanut spreads are separate foods", () => {
  const joint = listing("1L x 2's (Sukang Puti and Soy Sauce)", 8, 1, { type: "Seasonings" });
  const sweet = listing("Peanut Butter With Choco Chips 200g", 12, 2, { type: "Bread Fill" });
  const items = matchedOffers([joint, sweet]);
  assert.deepEqual(items.Toyo, []);
  assert.deepEqual(items.Suka, []);
  assert.deepEqual(items["Peanut butter"], []);
});

test("a pack combination can be bought at one store", () => {
  const packs = [
    { size: 40, price: 13, retailer: "ShopSuki" },
    { size: 350, price: 39.21, source: "DA market" },
    { size: 1000, price: 103.3, source: "DA market" },
  ];
  const quote = cheapestPurchase(720, packs);
  assert.equal(quote.cents, 10330);
  assert.deepEqual(quote.purchases.map((p) => p.offer.source), ["DA market"]);
});
