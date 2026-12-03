import { load } from "cheerio";
import { groceryRules, matchesFood, packSize } from "./shopsuki-matches.mjs";

const store = "https://shopsuki.ph";
export const groceryAisles = [
  "evaporada", "pasta", "cheese", "peanut-butter", "canned-meat", "canned-vegetables",
  "sauces-and-condiments", "baking-needs", "oil", "sugar", "mayonnaise", "margarine",
  "dried-fruits", "wraps-tortillas", "frozen-fruits-vegetables", "vegetables",
  "seasonings-breadings", "herbs-spices", "recipe-mixes", "salt", "pepper",
  "soy-sauce-vinegar", "pasta-sauce", "ketchup", "condiments", "sauces", "dressings",
];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readPublic(url, json = false) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { "user-agent": "AnoUlam/1.0 (grocery price check)" },
      signal: AbortSignal.timeout(30000),
    });
    if (response.ok) return json ? response.json() : response.text();
    if (json && response.status === 404) return null;
    if (attempt === 3 || (response.status !== 429 && response.status < 500))
      throw new Error(`ShopSuki returned ${response.status} for ${url}`);
    const wait = Number(response.headers.get("retry-after")) || 5 * 2 ** attempt;
    console.error(`ShopSuki ${response.status}. Waiting ${wait}s.`);
    await sleep(wait * 1000);
  }
}

function listingPage(html, url) {
  const $ = load(html);
  const script = $("script").toArray().map((tag) => $(tag).html() || "")
    .find((s) => /var meta\s*=\s*\{"products":/.test(s));
  const match = script?.match(/var meta\s*=\s*(\{"products":[^\n]*?\});/);
  if (!match) throw new Error("Missing product metadata on " + url);
  const { products } = JSON.parse(match[1]);
  const cards = new Map();
  $(".product-item").each((_, el) => {
    const card = $(el);
    const link = card.find(".product-item__title").first();
    const handle = link.attr("href")?.split("/products/")[1]?.split("?")[0];
    if (!handle) return;
    cards.set(handle, {
      title: link.text().trim(), available: !!card.find('button[data-action="add-to-cart"]:not([disabled])').length,
      variantId: card.find('input[name="id"]').attr("value"),
    });
  });
  if (!Array.isArray(products) || products.length !== cards.size)
    throw new Error("Incomplete product cards on " + url);
  const more = $("a.pagination__next, link[rel=next]").first().attr("href");
  return { products, cards, next: more ? new URL(more, url).href : null };
}

// The storefront publishes a product total per aisle. Only a complete walk may replace a snapshot.
export async function collectShopSuki(aisles = groceryAisles) {
  const checkedOn = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const catalogue = new Map();
  for (const aisle of aisles) {
    const base = store + "/collections/" + aisle;
    let url = base + "?view=boost-pfs-original", expected, pages = 0;
    const found = new Set(), seenPages = new Set();
    while (url) {
      if (seenPages.has(url) || new URL(url).origin !== store || new URL(url).pathname !== new URL(base).pathname)
        throw new Error("Invalid next page in " + aisle);
      seenPages.add(url);
      const html = await readPublic(url);
      if (!pages) {
        const count = load(html)(".collection__products-count").first().text().match(/[\d,]+/);
        if (!count) throw new Error("Missing product count in " + aisle);
        expected = Number(count[0].replaceAll(",", ""));
      }
      const page = listingPage(html, url);
      for (const p of page.products) {
        const card = page.cards.get(p.handle);
        if (!card) throw new Error("Missing product card for " + p.handle);
        found.add(p.id);
        if (catalogue.has(p.id)) continue;
        const variants = p.variants.map((v) => ({
          title: v.public_title ? card.title + " · " + v.public_title : card.title,
          productTitle: card.title, option: v.public_title || "", type: p.type, vendor: p.vendor,
          handle: p.handle, variantId: String(v.id), price: v.price / 100, checkedOn,
          available: p.variants.length === 1 ? card.available && String(v.id) === card.variantId : null,
        }));
        catalogue.set(p.id, variants);
      }
      pages++;
      url = page.next;
      await sleep(650);
    }
    if (found.size !== expected) throw new Error(`Incomplete aisle ${aisle}: ${found.size}/${expected}`);
    console.error(`${aisle}: ${found.size} listings, ${pages} pages`);
  }
  const rows = [...catalogue.values()].flat();
  return { checkedOn, store, aisles, productCount: catalogue.size, rows };
}

async function productRows(handle, checkedOn) {
  const product = await readPublic(store + "/products/" + handle + ".js", true);
  if (product === null) return [];
  if (product.handle !== handle || !Array.isArray(product.variants)) throw new Error("Missing product " + handle);
  const description = load(product.description || "").text();
  const sheetCounts = [...description.matchAll(/\b(?:contains?|includes?|pack of)\s+(\d+)\s+(?:sheets|wrappers|stalks)\b/gi)];
  const piecesPerPack = product.variants.length === 1 && sheetCounts.length === 1 ? Number(sheetCounts[0][1]) : undefined;
  return product.variants.map((v) => ({
    handle, checkedOn, type: product.type, vendor: product.vendor, piecesPerPack,
    title: v.public_title || (v.title && v.title !== "Default Title")
      ? product.title + " · " + (v.public_title || v.title) : product.title,
    productTitle: product.title, option: v.title === "Default Title" ? "" : v.title,
    variantId: String(v.id), price: v.price / 100, available: v.available === true,
  }));
}

// Some listings (e.g. raisins in the salad aisle) are missing from the
// related collections. The shop's own product index also covers those aisles.
export async function completeCatalogue(catalogue) {
  const rules = Object.values(groceryRules);
  const rows = new Map(catalogue.rows.map((p) => [p.variantId, p]));
  const known = new Set(catalogue.rows.map((p) => p.handle));
  const check = new Set(catalogue.rows.filter((p) => rules.some((s) => matchesFood(s, p)
    && (p.available === null || (s.unit === "pc" && p.available && !packSize(p, "pc"))))).map((p) => p.handle));
  const index = load(await readPublic(store + "/sitemap.xml"), { xmlMode: true });
  const maps = index("sitemap loc").toArray().map((el) => index(el).text()).filter((url) => url.startsWith(store + "/sitemap_products_"));
  if (!maps.length) throw new Error("Missing ShopSuki product index");
  const indexed = new Set();
  for (const url of maps) {
    const page = load(await readPublic(url), { xmlMode: true });
    const entries = page("url");
    if (!entries.length) throw new Error("Empty product index page " + url);
    entries.each((_, el) => {
      const location = page(el).children("loc").text();
      const handle = location.match(/^https:\/\/shopsuki\.ph\/products\/([\w-]+)$/)?.[1];
      if (!handle) return;
      indexed.add(handle);
      if (known.has(handle)) return;
      const title = page(el).find("image\\:title").first().text() || handle.replaceAll("-", " ");
      if (rules.some((s) => s.include.test(title) && !s.exclude?.test(title))) check.add(handle);
    });
    await sleep(650);
  }
  console.error(indexed.size + " indexed listings; checking " + check.size + " additional or ambiguous products");
  let checked = 0, removedAisleProducts = 0;
  for (const handle of check) {
    const variants = await productRows(handle, catalogue.checkedOn);
    if (!variants.length && known.has(handle)) removedAisleProducts++;
    for (const [id, existing] of rows)
      if (existing.handle === handle) rows.delete(id);
    for (const variant of variants) rows.set(variant.variantId, variant);
    if (++checked % 60 === 0) console.error(checked + "/" + check.size + " products checked");
    await sleep(650);
  }
  const capturedAt = new Date().toISOString();
  if (new Date(Date.parse(capturedAt) + 8 * 3600000).toISOString().slice(0, 10) !== catalogue.checkedOn)
    throw new Error("The shop check crossed midnight in Manila. Start a fresh capture.");
  return { ...catalogue, capturedAt, indexedProducts: indexed.size, removedAisleProducts, variantCount: rows.size, rows: [...rows.values()] };
}
