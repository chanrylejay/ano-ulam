import type { PriceMap } from "./recipes.ts";

export const regions = {
  ncr: "NCR",
  car: "CAR",
  ilocos: "Ilocos",
  "cagayan-valley": "Cagayan Valley",
  "central-luzon": "Central Luzon",
  calabarzon: "CALABARZON",
  mimaropa: "MIMAROPA",
  bicol: "Bicol",
  "western-visayas": "Western Visayas",
  "central-visayas": "Central Visayas",
  "eastern-visayas": "Eastern Visayas",
  "zamboanga-peninsula": "Zamboanga Peninsula",
  "northern-mindanao": "Northern Mindanao",
  davao: "Davao Region",
  soccsksargen: "SOCCSKSARGEN",
  barmm: "BARMM",
  caraga: "Caraga",
} as const;
export type Region = keyof typeof regions;
export const isRegion = (slug: unknown): slug is Region =>
  typeof slug === "string" && Object.hasOwn(regions, slug);
export const regionalSource = "https://anomura.today/data/";
export const regionalFeed = "https://data.anomura.today/v1/palengke/index.json";

// Only exact product and sale-unit matches. Whole chicken is not a leg-quarter quote.
const series: Record<string, [string, string]> = {
  "bigas-regular-local": ["Regular Milled", "kg"],
  "bigas-regular-imported": ["Regular Milled", "kg"],
  liempo: ["Pork Belly (Liempo)", "kg"],
  kasim: ["Pork Picnic Shoulder (Kasim)", "kg"],
  "baka-brisket": ["Beef Brisket", "kg"],
  "itlog-medium": ["Chicken Egg (White Medium)", "pc"],
  bangus: ["Bangus", "kg"],
  "galunggong-local": ["Galunggong", "kg"],
  "galunggong-imported": ["Galunggong", "kg"],
  tilapia: ["Tilapia", "kg"],
  tamban: ["Sardines (Tamban)", "kg"],
  kamatis: ["Tomato", "kg"],
  talong: ["Eggplant", "kg"],
  ampalaya: ["Ampalaya", "kg"],
  sitaw: ["Pole Sitao", "kg"],
  kalabasa: ["Squash", "kg"],
  "pechay-native": ["Native Pechay", "kg"],
  repolyo: ["Cabbage", "kg"],
  patatas: ["White Potato", "kg"],
  carrots: ["Carrots", "kg"],
  sayote: ["Chayote", "kg"],
  "mantika-palm-1l": ["Cooking Oil (Palm) 1 L", "L"],
};
type Data = {
  items?: { id: string; unit: string }[];
  regions?: { slug: string; da_date: string; prices: Record<string, number> }[];
};
export function regionalMarket(data: Data, slug: Region) {
  const region = data.regions?.find((r) => r.slug === slug);
  if (!region?.prices || !/^\d{4}-\d\d-\d\d$/.test(region.da_date)) return null;
  const prices: PriceMap = {};
  for (const item of data.items || []) {
    const map = series[item.id],
      value = region.prices[item.id];
    if (map && item.unit === map[1] && Number.isFinite(value) && value > 0) {
      prices[map[0]] = Math.min(prices[map[0]] ?? Infinity, value);
    }
  }
  return Object.keys(prices).length ? { region: slug, date: region.da_date, prices } : null;
}
