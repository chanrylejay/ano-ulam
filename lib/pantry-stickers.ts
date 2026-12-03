import type { Need, Offer } from "./basket.ts";

// The recipe or household supplies the display name. English aliases support search and asset filenames.
const labels = new Map<string, string>([
  ["Ampalaya", "Bitter melon"],
  ["Asin", "Salt"],
  ["Asukal", "Sugar"],
  ["Atay ng baboy", "Pork liver"],
  ["Atsuete oil", "Annatto oil"],
  ["Atsuete powder", "Annatto powder"],
  ["Bagoong alamang", "Shrimp paste"],
  ["Banana ketchup", "Banana ketchup"],
  ["Bangus", "Milkfish"],
  ["Bawang", "Garlic"],
  ["Beef", "Beef"],
  ["Bell pepper", "Bell pepper"],
  ["Berdeng papaya", "Green papaya"],
  ["Bigas", "Rice"],
  ["Breadcrumbs", "Breadcrumbs"],
  ["Broccoli", "Broccoli"],
  ["Carrots", "Carrots"],
  ["Chicken", "Chicken"],
  ["Chicken Breast", "Chicken breast"],
  ["Chicken Wings", "Chicken wings"],
  ["Cornstarch", "Cornstarch"],
  ["Elbow macaroni", "Elbow macaroni"],
  ["Evaporated milk", "Evaporated milk"],
  ["Flour", "Flour"],
  ["Gabi", "Taro"],
  ["Galunggong", "Round scad"],
  ["Gata", "Coconut milk"],
  ["Grated cheese", "Grated cheese"],
  ["Green peas", "Green peas"],
  ["Ground Pork", "Ground pork"],
  ["Hotdog", "Hot dog"],
  ["Itlog", "Egg"],
  ["Kalabasa", "Squash"],
  ["Kalamansi", "Calamansi"],
  ["Kamatis", "Tomato"],
  ["Kangkong", "Water spinach"],
  ["Kintsay", "Chinese celery"],
  ["Laurel", "Bay leaves"],
  ["Liempo", "Pork belly"],
  ["Liver spread", "Liver spread"],
  ["Lumpia wrapper", "Spring roll wrappers"],
  ["Luya", "Ginger"],
  ["Mais", "Corn"],
  ["Malunggay", "Moringa leaves"],
  ["Mang Tomas sauce", "Mang Tomas roast sauce"],
  ["Mantika", "Cooking oil"],
  ["Margarine", "Margarine"],
  ["Mayonnaise", "Mayonnaise"],
  ["Okra", "Okra"],
  ["Oyster sauce", "Oyster sauce"],
  ["Paminta", "Ground pepper"],
  ["Pamintang buo", "Peppercorns"],
  ["Patatas", "Potato"],
  ["Patis", "Fish sauce"],
  ["Peanut butter", "Peanut butter"],
  ["Pechay", "Bok choy"],
  ["Pork", "Pork"],
  ["Pork Chop", "Pork chop"],
  ["Puso ng saging", "Banana blossom"],
  ["Raisins", "Raisins"],
  ["Repolyo", "Cabbage"],
  ["Sayote", "Chayote"],
  ["Sibuyas", "Onion"],
  ["Siling green", "Green chili"],
  ["Siling haba", "Long green chili"],
  ["Siling labuyo", "Bird’s eye chili"],
  ["Sinigang mix", "Tamarind soup mix"],
  ["Sitaw", "Yardlong beans"],
  ["Suka", "Vinegar"],
  ["Sweet chili sauce", "Sweet chili sauce"],
  ["Talong", "Eggplant"],
  ["Tamban", "Sardine"],
  ["Tanglad", "Lemongrass"],
  ["Tilapia", "Tilapia"],
  ["Tomato sauce", "Tomato sauce"],
  ["Toyo", "Soy sauce"],
  ["Upo", "Bottle gourd"],
]);

export const everydayIngredients = [
  "Sibuyas", "Bawang", "Kamatis", "Itlog", "Mantika",
  "Asin", "Luya", "Kalamansi", "Toyo", "Suka",
  "Talong", "Bigas", "Patis", "Paminta", "Asukal",
  "Pechay", "Sitaw", "Kalabasa", "Sayote", "Patatas",
  "Pork", "Chicken", "Bangus", "Tilapia", "Gata",
];

export function englishPantryName(name: string) {
  return labels.get(name) ?? name;
}

export function stickerPath(name: string) {
  const label = labels.get(name);
  const slug = label ? label.toLowerCase().replace(/’/g, "").replace(/ /g, "-") : "custom-ingredient";
  return `/ingredient-stickers/${slug}.webp`;
}

export function pantryGroup(need: Need) {
  if (need.name === "Itlog" || need.section === "Karne" || need.section === "Isda") return "Karne";
  if (need.name === "Kintsay" || need.name === "Tanglad") return "Gulay";
  if (need.section === "Gulay at rekado" && need.name !== "Bagoong alamang") return "Gulay";
  return need.section === "Iba pang sangkap" ? "Custom" : "Grocery";
}

export function englishOfferSource(offer: Offer) {
  if (offer.source === "Suki ko") return "Your market stall";
  if (!offer.market && offer.source === "Tantiyang palengke") return "Market estimate";
  if (!offer.market && offer.source === "Halimbawang tingi ni Chan") return "Chan’s sample stall price";
  return offer.source;
}
