// Match the food as sold, including its net weight or volume. A sachet, a jar
// and a multipack can all win for different quantities of the same ingredient.
const seasoning = ["Seasonings"];
const baking = ["Baking Needs"];
const commodity = ["Commodities"];
const rule = (unit, types, include, exclude) => ({ unit, types, include, exclude });
export const groceryRules = {
  "Tomato sauce": rule("g", [...seasoning, "Canned Vegetables"], /\btomato sauce\b/i, /spaghetti|pasta kit|with (?:meat|tuna|sardines)|hot sauce/i),
  "Sinigang mix": rule("g", seasoning, /\bsinigang\b/i, /\b(?:isda|fish|miso|bayabas|guava|pakwan|gabi|spicy|lemongrass|lemon grass)\b/i),
  Gata: rule("ml", [...seasoning, ...baking, "Creams"], /\b(?:coconut (?:cream|milk)|gata)\b/i, /alamang|bagoong|sauce|powder|adobo|vinegar|beverage|flavo[u]?r|sweetened/i),
  "Liver spread": rule("g", ["Canned Meat", "Bread Fill"], /\bliver spread\b/i),
  "Grated cheese": rule("g", ["Bread Fill", "Creams (Chilled)", "Creams"], /\b(?:cheese|cheddar|queso|quickmelt|quikmelt)\b/i, /spread|slice|squeeze|cream cheese|cheese cream|mayo|sauce|powder|triangle|stick|sandwich|flavou?red|curls|ring|ball|pimiento|pimento|with ham/i),
  "Peanut butter": rule("g", ["Bread Fill", "Nuts & Preserves"], /\bpeanut butter\b/i, /choco|biscuit|wafer|sandwich|cookie|jelly|jam|bar\b|powder|pinipig/i),
  "Elbow macaroni": rule("g", ["Pasta"], /\belbows?\b/i, /instant|cheese|sauce|noodle|salad kit/i),
  "Evaporated milk": rule("ml", ["Creams", "Milk"], /\b(?:evaporada|evaporated|evapsarap)\b/i, /filled|condens|flavou?r|chocolate|combo/i),
  Mantika: rule("ml", commodity, /\b(?:cooking|vegetable|palm|coconut|canola|corn|soya?|soybean|sunflower) (?:cooking )?(?:oil|olein)\b/i, /extra virgin|flavou?r|chili|spray|with omega/i),
  Toyo: rule("ml", seasoning, /\b(?:soy sauce|toyo)\b/i, /vinegar|suka|doble buenas|spicy|calamansi|kalamansi|lemon|sweet|marinade|oyster|teriyaki|seasoned/i),
  Suka: rule("ml", seasoning, /\b(?:vinegar|sukang puti|suka)\b/i, /soy|toyo|doble buenas|spic|chili|balsamic|wine|cider|pinakurat|sinamak|dressing|rice vinegar|seasoned|mix|\b(?:red|black)\b/i),
  Patis: rule("ml", seasoning, /\b(?:patis|fish sauce)\b/i, /chili|spicy|calamansi/i),
  Asin: rule("g", seasoning, /\b(?:iodi[sz]ed (?:fine )?salt|rock salt|sea salt|table salt|salt refined)\b/i, /garlic|pepper|herb|truffle|smoked|celery/i),
  Paminta: rule("g", seasoning, /(?=.*\b(?:black pepper|paminta)\b)(?=.*\b(?:ground|powder|cracked)\b)/i, /seasoning mix|salt|breading/i),
  "Pamintang buo": rule("g", seasoning, /(?:\bpeppercorns?\b|(?=.*\bblack pepper\b)(?=.*\b(?:seeds?|whole)\b))/i, /ground|powder|cracked|mix|brine/i),
  Asukal: rule("g", commodity, /\bsugar\b/i, /powder|confection|coco|icing|bar\b|flavou?r|replacement|substitute|sugar free|stevia|diet/i),
  Flour: rule("g", baking, /\b(?:all[ -]purpose|first class|plain|wheat) flour\b/i, /whole wheat|self.raising|gluten.free|breading|mix\b/i),
  Cornstarch: rule("g", baking, /\b(?:corn ?starch|gawgaw)\b/i),
  Laurel: rule("g", seasoning, /\b(?:bay|laurel) (?:leaf|leaves)\b/i, /ground|powder|seasoning mix/i),
  "Mang Tomas sauce": rule("g", seasoning, /mang tomas.*sarsa|(?:lechon|litson) sauce/i, /hot|spicy/i),
  Tanglad: rule("pc", ["Vegetables"], /\b(?:tanglad|lemon ?grass)\b/i),
  "Green peas": rule("g", ["Canned Vegetables", "Frozen"], /\b(?:green|sweet) peas\b/i, /carrot|corn|mix|fried|snack/i),
  "Banana ketchup": rule("g", seasoning, /\bbanana (?:ket|cat)chup\b/i, /spicy|hot\b/i),
  "Oyster sauce": rule("g", seasoning, /\boyster sauce\b/i, /mushroom|vegetarian|mix\b|spicy/i),
  Raisins: rule("g", ["Salads", "Nuts & Preserves"], /\braisins\b/i, /chocolate|mix|yogurt|covered/i),
  Breadcrumbs: rule("g", [...seasoning, ...baking], /\b(?:bread ?crumbs|panko)\b/i, /flavou?r|seasoned|garlic|spicy/i),
  Mayonnaise: rule("ml", ["Salads", "Bread Fill"], /\b(?:mayonnaise|mayo)\b/i, /cheese|cheddar|cheedar|dressing|sandwich spread|flavou?r|spicy|garlic|tuna|bacon|chicken|wasabi|umami twist/i),
  Margarine: rule("g", ["Bread Fill", "Creams (Chilled)"], /\bmargarine\b/i, /sweet|flavou?r|garlic|chocolate/i),
  "Atsuete powder": rule("g", seasoning, /(?=.*\b(?:a[ct]?[hs]?uete|atsuete|atchuete|annatto|annato)\b)(?=.*\bpowder\b)/i),
  "Atsuete oil": rule("ml", [...seasoning, ...commodity], /\b(?:atsuete|asuete|achuete|atchuete|annatto|annato)(?: infused)? oil\b/i),
  "Sweet chili sauce": rule("g", seasoning, /\bsweet (?:thai )?chill?i sauce\b/i),
  "Lumpia wrapper": rule("pc", ["Vegetables", "Frozen", "Bread"], /\b(?:lumpia|spring roll) (?:food )?(?:wrap(?:per)?s?|pastry)\b/i),
};

export function matchesFood(spec, row) {
  return spec.types.includes(row.type) && spec.include.test(row.title) && !spec.exclude?.test(row.title)
    && !/\b(?:combo|bundle|buy\s+\d+\s+(?:get|take)|assorted)\b|\+/i.test(normalizeSize(row.title));
}

function normalizeSize(text) {
  const fractions = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
  return text.toLowerCase().replace(/[’′]/g, "'").replace(/[×✕]/g, "x")
    .replace(/(\d*)\s*([½¼¾])/g, (_, whole, part) => String(Number(whole) + fractions[part]))
    .replace(/(\d+)\s+(\d+)\/(\d+)(?=\s*(?:k?g|ml|l)\b)/g, (_, whole, num, den) => String(Number(whole) + Number(num) / Number(den)))
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/(\d+)\s*\+\s*(\d+)\s+(?:sachets?|cans?|bottles?|packs?)$/, (_, base, bonus) => "x " + (Number(base) + Number(bonus)));
}

function measuredSize(text, unit) {
  const number = "(\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
  const units = { g: "kilograms?|kilos?|kgs?|grams?|grms?|gms?|gr|g", ml: "millilit(?:er|re)s?|lit(?:er|re)s?|mls?|ltr?s?|l", pc: "pieces?|pcs?|sheets?|stalks?|'s|s" };
  const pattern = new RegExp("(?<![\\d./])" + number + "\\s*(" + units[unit] + ")\\b", "g");
  const sizes = [...text.matchAll(pattern)];
  if (!sizes.length && unit === "ml") {
    // Retail food gallons in the Philippines are sold as 3.785 L.
    const gallon = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*gal(?:lon)?s?\b/);
    if (gallon && !/\bx\s*\d|\d\s*x\b|imperial/.test(text)) return Number(gallon[1]) * 3785 || null;
  }
  if (sizes.length !== 1) return null;
  const [match, amount, suffix] = sizes[0];
  const [num, den = 1] = amount.split("/").map(Number);
  let size = num / den;
  if (unit === "g" && /^(?:kg|kilo)/.test(suffix)) size *= 1000;
  if (unit === "ml" && suffix.startsWith("l")) size *= 1000;
  const start = sizes[0].index;
  const before = text.slice(0, start).match(/(?:^|\s|\()(\d+)\s*x\s*$/);
  const after = text.slice(start + match.length).match(/^\s*x\s*(\d+)(?:\s*(?:'s|s|pcs?|pieces?|packs?|sachets?))?\b/);
  if (before && after) return null;
  if (before || after) size *= Number((before || after)[1]);
  return Number.isFinite(size) && size > 0 ? size : null;
}

export function packSize(row, unit) {
  // A size selection overrides a generic title. A count-only option on a
  // measured product needs the quantity per pack to be explicit.
  const option = normalizeSize(row.option || "");
  const title = normalizeSize(row.productTitle || row.title);
  const optionSize = option && measuredSize(option, unit);
  if (optionSize) return optionSize;
  if (option && /\d/.test(option) && !title.includes(option)) return null;
  return measuredSize(title, unit) ?? (unit === "pc" ? row.piecesPerPack ?? null : null);
}

export function matchedOffers(catalogue) {
  return Object.fromEntries(Object.entries(groceryRules).map(([name, spec]) => {
    const bySize = new Map();
    for (const row of catalogue) {
      if (row.available !== true || !Number.isFinite(row.price) || row.price <= 0 || !matchesFood(spec, row)) continue;
      if (!/^[\w-]+$/.test(row.handle) || !/^\d+$/.test(row.variantId)) continue;
      const size = packSize(row, spec.unit);
      if (!size) continue;
      const best = bySize.get(size);
      if (!best || row.price < best.price || (row.price === best.price && row.title < best.label)) {
        bySize.set(size, { size, price: row.price, label: row.title, url: "https://shopsuki.ph/products/" + row.handle + "?variant=" + row.variantId });
      }
    }
    const packs = [...bySize.values()].sort((a, b) => a.size - b.size);
    return [name, packs.filter((a) => !packs.some((b) => b.size > a.size && b.price < a.price))];
  }));
}
