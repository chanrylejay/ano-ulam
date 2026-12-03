import { roundQty } from "./purchase.ts";

export const palmOilBottles = [
  { key: "Cooking Oil (Palm) 350 ml", ml: 350, label: "350 ml", pattern: /(?:^|[^\d.])350\s*ml\b/i },
  {
    key: "Cooking Oil (Palm) 1 L",
    ml: 1000,
    label: "1 L",
    pattern: /(?:^|[^\d.])(?:1\s*(?:l|liters?|litres?)|1[ ,]?000\s*ml)\b/i,
  },
];

// Physical recipe quantities do not change when a different retail pack wins.
export const packaged: Record<string, [number, string]> = {
  Gata: [225, "ml"],
  "Tomato sauce": [115, "g"],
  "Sinigang mix": [11, "g"],
  "Liver spread": [85, "g"],
  "Grated cheese": [45, "g"],
  "Peanut butter": [140, "g"],
  "Elbow macaroni": [200, "g"],
  "Evaporated milk": [140, "ml"],
};

// Approximate grams per teaspoon for dry ingredients measured by volume.
export const stapleUnits: Record<string, { unit: string; perTsp?: number }> = {
  Mantika: { unit: "ml" }, Toyo: { unit: "ml" }, Suka: { unit: "ml" }, Patis: { unit: "ml" },
  Asin: { unit: "g", perTsp: 6 }, Paminta: { unit: "g", perTsp: 2.3 },
  "Pamintang buo": { unit: "g", perTsp: 2.3 }, Asukal: { unit: "g", perTsp: 4 },
  Flour: { unit: "g", perTsp: 2.6 }, Cornstarch: { unit: "g", perTsp: 2.7 },
  Laurel: { unit: "g" }, "Mang Tomas sauce": { unit: "g" }, Tanglad: { unit: "pc" },
  "Green peas": { unit: "g", perTsp: 3.3 }, "Banana ketchup": { unit: "g", perTsp: 5.5 },
  "Oyster sauce": { unit: "g", perTsp: 6 }, Raisins: { unit: "g", perTsp: 3.25 },
  Breadcrumbs: { unit: "g", perTsp: 1.67 }, Mayonnaise: { unit: "ml" },
  Margarine: { unit: "g", perTsp: 4.7 }, "Atsuete powder": { unit: "g", perTsp: 2.3 },
  "Atsuete oil": { unit: "ml" }, "Sweet chili sauce": { unit: "g", perTsp: 6 },
  "Lumpia wrapper": { unit: "pc" }, "Puso ng saging": { unit: "pc" },
  "Siling labuyo": { unit: "pc" }, Kintsay: { unit: "pc" },
};

export function numberAtStart(value: string) {
  const [top, bottom] = (value.match(/^\d+(?:\/\d+|\.\d+)?/)?.[0] || "1").split("/").map(Number);
  return bottom ? top / bottom : top;
}

export function pantryQuantity(name: string, amount: string) {
  const n = numberAtStart(amount);
  let qty = n,
    unit = stapleUnits[name]?.unit || "pc";
  if (name === "Bawang") {
    unit = "ulo";
    qty = /clove/.test(amount) ? n / 10 : n;
  } else if (name === "Bell pepper") {
    unit = "g";
    qty = n * 125;
  } else if (name === "Laurel") qty = n * 0.2;
  else if (name === "Mang Tomas sauce") qty = n * 40;
  else if (/cup|tbsp|tsp/.test(amount)) {
    const tsp = n * (/cup/.test(amount) ? 48 : /tbsp/.test(amount) ? 3 : 1);
    qty = tsp * (unit === "ml" ? 5 : stapleUnits[name]?.perTsp || 1);
  }
  return { qty: roundQty(qty), unit };
}
