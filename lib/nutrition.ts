import { needsFor } from "./basket.ts";
import type { Recipe } from "./recipes.ts";

export interface RecipeNutrition {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
}

interface IngredientNutrition extends RecipeNutrition {
  edibleFraction?: number;
  measure?: { unit: string; grams: number };
  labelServing?: { unit: string; qty: number };
}

// Values are per 100 g edible portion unless a label serving is specified.
// PhilFCT references use https://i.fnri.dost.gov.ph/fct/library/report/{id}#page=1.
// USDA references use https://fdc.nal.usda.gov/food-details/{id}/nutrients.
const NUTRITION_TABLE: Record<string, IngredientNutrition> = {
  Chicken: { calories: 187, protein: 17.6, fat: 13, carbs: 0, fiber: 0, edibleFraction: 0.74 }, // PhilFCT 3815
  "Chicken Breast": { calories: 120, protein: 22.5, fat: 2.62, carbs: 0, fiber: 0 }, // USDA 171077, boneless skinless
  "Chicken Wings": { calories: 194, protein: 18.9, fat: 13.2, carbs: 0, fiber: 0, edibleFraction: 0.62 }, // PhilFCT 3816
  Pork: { calories: 193, protein: 18.71, fat: 12.51, carbs: 0, fiber: 0 }, // USDA 168255, picnic shoulder lean and fat
  "Ground Pork": { calories: 263, protein: 16.88, fat: 21.19, carbs: 0, fiber: 0 }, // USDA 167902
  Liempo: { calories: 393, protein: 14.5, fat: 37.2, carbs: 0, fiber: 0, edibleFraction: 0.97 }, // PhilFCT 3854
  "Pork Chop": { calories: 170, protein: 20.71, fat: 9.03, carbs: 0, fiber: 0, edibleFraction: 199 / 259 }, // USDA 168238, center loin
  "Atay ng baboy": { calories: 134, protein: 21.39, fat: 3.65, carbs: 2.47, fiber: 0 }, // USDA 167862
  Beef: { calories: 211, protein: 18.2, fat: 15.4, carbs: 0, fiber: 0, edibleFraction: 0.84 }, // PhilFCT 3712
  Tilapia: { calories: 107, protein: 18.1, fat: 3.8, carbs: 0, fiber: 0, edibleFraction: 0.46 }, // PhilFCT 4125
  Bangus: { calories: 137, protein: 19.8, fat: 6.4, carbs: 0, fiber: 0, edibleFraction: 0.65 }, // PhilFCT 4054
  Galunggong: { calories: 100, protein: 20.4, fat: 2.1, carbs: 0, fiber: 0, edibleFraction: 0.49 }, // PhilFCT 4085
  Tamban: { calories: 120, protein: 19.5, fat: 4.7, carbs: 0, fiber: 0, edibleFraction: 0.52 }, // PhilFCT 4083
  Itlog: { calories: 143, protein: 12.56, fat: 9.51, carbs: 0.72, fiber: 0, measure: { unit: "pc", grams: 44 } }, // USDA 171287

  Kamatis: { calories: 18, protein: 0.88, fat: 0.2, carbs: 3.89, fiber: 1.2 }, // USDA 170457
  Talong: { calories: 25, protein: 0.98, fat: 0.18, carbs: 5.88, fiber: 3 }, // USDA 169228
  Sitaw: { calories: 38, protein: 2.7, fat: 0.3, carbs: 6.2, fiber: 3.7, edibleFraction: 0.95 }, // PhilFCT 3511
  Kalabasa: { calories: 68, protein: 1.2, fat: 0.2, carbs: 15.3, fiber: 1.6, edibleFraction: 0.77 }, // PhilFCT 3504
  Pechay: { calories: 13, protein: 1.5, fat: 0.2, carbs: 2.18, fiber: 1 }, // USDA 170390
  Ampalaya: { calories: 17, protein: 1, fat: 0.17, carbs: 3.7, fiber: 2.8 }, // USDA 168393
  Kangkong: { calories: 19, protein: 2.6, fat: 0.2, carbs: 3.13, fiber: 2.1, measure: { unit: "tali", grams: 175 } }, // USDA 169301, existing bunch estimate
  Upo: { calories: 20, protein: 0.4, fat: 0.1, carbs: 4.3, fiber: 0.7, measure: { unit: "pc", grams: 500 } }, // PhilFCT 3304, 500 g diced in comparable Ginisang Upo recipes
  Gabi: { calories: 141, protein: 2.3, fat: 0.2, carbs: 32.6, fiber: 5, edibleFraction: 0.77 }, // PhilFCT 3182
  Mais: { calories: 86, protein: 3.27, fat: 1.35, carbs: 18.7, fiber: 2, measure: { unit: "pc", grams: 102 } }, // USDA 169998, one medium ear
  Repolyo: { calories: 25, protein: 1.28, fat: 0.1, carbs: 5.8, fiber: 2.5 }, // USDA 169975
  Patatas: { calories: 77, protein: 2.05, fat: 0.09, carbs: 17.49, fiber: 2.1 }, // USDA 170026
  Carrots: { calories: 41, protein: 0.93, fat: 0.24, carbs: 9.58, fiber: 2.8 }, // USDA 170393
  "Bell pepper": { calories: 26, protein: 0.99, fat: 0.3, carbs: 6.03, fiber: 2.1 }, // USDA 170108, red
  Broccoli: { calories: 34, protein: 2.82, fat: 0.37, carbs: 6.64, fiber: 2.6 }, // USDA 170379
  Sayote: { calories: 23, protein: 0.5, fat: 0.1, carbs: 5.1, fiber: 0.6, edibleFraction: 0.79 }, // PhilFCT 3329
  "Puso ng saging": { calories: 39, protein: 1.6, fat: 0.4, carbs: 7.2, fiber: 3.7, measure: { unit: "pc", grams: 250 }, edibleFraction: 0.52 }, // PhilFCT 3292, assumed small bud
  Bawang: { calories: 149, protein: 6.36, fat: 0.5, carbs: 33.06, fiber: 2.1, measure: { unit: "ulo", grams: 30 } }, // USDA 169230, 3 g/clove, 10 cloves/head as in basket
  Sibuyas: { calories: 40, protein: 1.1, fat: 0.1, carbs: 9.34, fiber: 1.7, measure: { unit: "pc", grams: 110 } }, // USDA 170000, one medium onion
  Luya: { calories: 80, protein: 1.82, fat: 0.75, carbs: 17.77, fiber: 2, measure: { unit: "pc", grams: 30 } }, // USDA 169231, estimated thumb-size piece
  Kalamansi: { calories: 25, protein: 0.42, fat: 0.07, carbs: 8.42, fiber: 0.4, measure: { unit: "pc", grams: 3.8 } }, // USDA 168156, lime juice proxy, 38% of a 10 g fruit from PhilFCT 3605
  "Siling green": { calories: 40, protein: 2, fat: 0.2, carbs: 9.46, fiber: 1.5 }, // USDA 170497
  "Siling labuyo": { calories: 40, protein: 1.87, fat: 0.44, carbs: 8.81, fiber: 1.5, measure: { unit: "pc", grams: 2 } }, // USDA 170106, red chilli proxy
  Kintsay: { calories: 14, protein: 0.69, fat: 0.17, carbs: 2.97, fiber: 1.6, measure: { unit: "pc", grams: 17 } }, // USDA 169988, small stalk

  "Elbow macaroni": { calories: 371, protein: 13.04, fat: 1.51, carbs: 74.67, fiber: 3.2 }, // USDA 168927, dry
  "Evaporated milk": { calories: 146, protein: 2, fat: 12, carbs: 8, fiber: 0.7, labelServing: { unit: "ml", qty: 115 } }, // Alaska Evaporada manufacturer label
  Gata: { calories: 230, protein: 2.29, fat: 23.84, carbs: 5.54, fiber: 2.2, measure: { unit: "ml", grams: 1 } }, // USDA 170172, raw coconut milk
  "Peanut butter": { calories: 589, protein: 24.06, fat: 49.94, carbs: 21.57, fiber: 8 }, // USDA 172469, chunky
  "Lumpia wrapper": { calories: 316, protein: 10.6, fat: 0.5, carbs: 67.2, fiber: 2, measure: { unit: "pc", grams: 10.5 } }, // PhilFCT 3162, 210 g per 20 sheets in a comparable small wrapper pack
  "Tomato sauce": { calories: 24, protein: 1.2, fat: 0.3, carbs: 5.31, fiber: 1.5 }, // USDA 170054, canned
  "Liver spread": { calories: 185, protein: 9.3, fat: 9.8, carbs: 14.9, fiber: 1.7 }, // PhilFCT 3941
  "Sinigang mix": { calories: 5, protein: 0, fat: 0, carbs: 1, fiber: 0, labelServing: { unit: "g", qty: 2.8 } }, // Knorr Original family-pack panel
  "Bagoong alamang": { calories: 61, protein: 12.4, fat: 1, carbs: 0.6, fiber: 1.3, measure: { unit: "takal", grams: 15 } }, // PhilFCT 4344, one level spoon assumed
  "Green peas": { calories: 69, protein: 4.42, fat: 0.35, carbs: 12.58, fiber: 4.1 }, // USDA 170104, canned drained
  Raisins: { calories: 299, protein: 3.3, fat: 0.25, carbs: 79.32, fiber: 4.5 }, // USDA 168165
  Flour: { calories: 364, protein: 10.33, fat: 0.98, carbs: 76.31, fiber: 2.7 }, // USDA 168894
  Breadcrumbs: { calories: 395, protein: 13.35, fat: 5.3, carbs: 71.98, fiber: 4.5 }, // USDA 174928
  Cornstarch: { calories: 381, protein: 0.26, fat: 0.05, carbs: 91.27, fiber: 0.9 }, // USDA 169698
  Asukal: { calories: 380, protein: 0.12, fat: 0, carbs: 98.09, fiber: 0 }, // USDA 168833, brown sugar

  Mantika: { calories: 884, protein: 0, fat: 100, carbs: 0, fiber: 0, measure: { unit: "ml", grams: 13.6 / 15 } }, // USDA 171015, palm cooking oil
  Margarine: { calories: 717, protein: 0.16, fat: 80.71, carbs: 0.7, fiber: 0 }, // USDA 172346, 80% fat
  Mayonnaise: { calories: 680, protein: 0.96, fat: 74.85, carbs: 0.57, fiber: 0, measure: { unit: "ml", grams: 13.8 / 15 } }, // USDA 171009
  Toyo: { calories: 53, protein: 8.14, fat: 0.57, carbs: 4.93, fiber: 0.8, measure: { unit: "ml", grams: 16 / 15 } }, // USDA 174277
  Patis: { calories: 35, protein: 5.06, fat: 0.01, carbs: 3.64, fiber: 0, measure: { unit: "ml", grams: 18 / 15 } }, // USDA 174531
  Suka: { calories: 18, protein: 0, fat: 0, carbs: 0.04, fiber: 0, measure: { unit: "ml", grams: 14.9 / 15 } }, // USDA 172237
  "Oyster sauce": { calories: 51, protein: 1.35, fat: 0.25, carbs: 10.92, fiber: 0.3 }, // USDA 174529
  Paminta: { calories: 251, protein: 10.39, fat: 3.26, carbs: 63.95, fiber: 25.3 }, // USDA 170931
};

// Only measured sauté oil counts for these dishes. The amount absorbed by frying varies.
const SAUTE_OIL_ML = new Map([
  ["lechon-kawali", 0],
  ["lumpiang-shanghai", 0],
  ["tortang-talong", 0],
  ["pritong-tilapia", 0],
  ["pritong-manok", 0],
  ["pritong-bangus", 0],
  ["sarciadong-tilapia", 10],
  ["pritong-galunggong", 0],
  ["sarciadong-galunggong", 10],
  ["pritong-tamban", 0],
  ["tortang-giniling", 5],
  ["pritong-pork-chop", 0],
  ["pritong-liempo", 0],
  ["pritong-pakpak-ng-manok", 0],
]);

// These amounts may be discarded, served on the side, or lack a reliable nutrient reference.
const PREP_EXCLUSIONS: Record<string, readonly string[]> = {
  "kare-kare": ["Bagoong alamang", "Atsuete powder"],
  "lechon-kawali": ["Bawang", "Mang Tomas sauce"],
  "lumpiang-shanghai": ["Sweet chili sauce"],
  "pritong-manok": ["Toyo", "Paminta"],
  "pritong-bangus": ["Toyo", "Paminta"],
  "pritong-pork-chop": ["Toyo", "Paminta"],
  "pritong-liempo": ["Toyo", "Paminta"],
  "pritong-pakpak-ng-manok": ["Toyo", "Bawang", "Paminta"],
  "chicken-inasal": ["Tanglad", "Luya", "Bawang", "Kalamansi", "Suka", "Atsuete oil", "Paminta", "Asukal"],
  "inihaw-na-liempo": ["Toyo", "Banana ketchup", "Paminta", "Siling labuyo"],
};

const NO_MACROS_OR_REMOVED = new Set(["Asin", "Laurel", "Pamintang buo"]);

export function recipeNutritionNote(recipe: Recipe): string | undefined {
  if (SAUTE_OIL_ML.has(recipe.id)) return "Absorbed frying oil excluded";
  const exclusions = PREP_EXCLUSIONS[recipe.id];
  if (exclusions?.includes("Atsuete oil")) return "Basting oil excluded";
  if (exclusions?.includes("Banana ketchup")) return "Glaze excluded";
  if (exclusions?.includes("Bagoong alamang")) return "Side of bagoong excluded";
}

function nutritionFactor(qty: number, unit: string, food: IngredientNutrition) {
  if (food.labelServing) return unit === food.labelServing.unit ? qty / food.labelServing.qty : 0;
  const grams = unit === "g" ? qty : unit === food.measure?.unit ? qty * food.measure.grams : 0;
  return grams * (food.edibleFraction ?? 1) / 100;
}

const BASE_SERVINGS = 2;

/** One serving is half the original batch. Shopping packs, add-ons and edits can change what is served. */
export function calculateRecipeNutrition(recipe: Recipe): RecipeNutrition {
  const totals: RecipeNutrition = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 };

  for (const { name, qty, unit } of needsFor(recipe, 1)) {
    if (NO_MACROS_OR_REMOVED.has(name) || PREP_EXCLUSIONS[recipe.id]?.includes(name)) continue;

    const food = NUTRITION_TABLE[name];
    if (!food) continue;

    const cookingQty = name === "Mantika" ? Math.min(qty, SAUTE_OIL_ML.get(recipe.id) ?? qty) : qty;
    const factor = nutritionFactor(cookingQty, unit, food);
    totals.calories += food.calories * factor;
    totals.protein += food.protein * factor;
    totals.fat += food.fat * factor;
    totals.carbs += food.carbs * factor;
    totals.fiber += food.fiber * factor;
  }

  const perServingGrams = (amount: number) => Math.round((amount / BASE_SERVINGS) * 10) / 10;
  return {
    calories: Math.round(totals.calories / BASE_SERVINGS),
    protein: perServingGrams(totals.protein),
    fat: perServingGrams(totals.fat),
    carbs: perServingGrams(totals.carbs),
    fiber: perServingGrams(totals.fiber),
  };
}
