import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateRecipeNutrition, recipeNutritionNote } from "../lib/nutrition.ts";
import { RECIPES } from "../lib/recipes.ts";

const recipeFor = (id) => RECIPES.find((recipe) => recipe.id === id);

test("Sopas counts the full cooking quantities of dry pasta and evaporada", () => {
  const recipe = recipeFor("sopas");
  const withoutPastaOrMilk = {
    ...recipe,
    ingredients: recipe.ingredients.filter(
      (ingredient) => !["Elbow macaroni", "Evaporated milk"].includes(ingredient.name),
    ),
  };
  const full = calculateRecipeNutrition(recipe);
  const reduced = calculateRecipeNutrition(withoutPastaOrMilk);

  // USDA dry pasta is 371 kcal per 100 g. The Alaska label is 146 kcal per 115 mL.
  const expectedCalories = (371 * 2 + 146 * 140 / 115) / 2;
  assert.ok(Math.abs(full.calories - reduced.calories - expectedCalories) < 1);
  assert.ok(Math.abs(full.carbs - reduced.carbs - (74.67 * 2 + 8 * 140 / 115) / 2) < 0.11);
});

test("Lumpiang Shanghai uses the 30 wrappers in the recipe", () => {
  const recipe = recipeFor("lumpiang-shanghai");
  const withoutWrappers = {
    ...recipe,
    pantryItems: recipe.pantryItems.filter((item) => item.name !== "Lumpia wrapper"),
  };
  const full = calculateRecipeNutrition(recipe);
  const reduced = calculateRecipeNutrition(withoutWrappers);

  const expectedCalories = 316 * (30 * 10.5 / 100) / 2;
  assert.ok(Math.abs(full.calories - reduced.calories - expectedCalories) < 1);
});

test("Fried bangus uses the PhilFCT whole-fish edible fraction", () => {
  assert.deepEqual(calculateRecipeNutrition(recipeFor("pritong-bangus")), {
    calories: 334,
    protein: 48.3,
    fat: 15.6,
    carbs: 0,
    fiber: 0,
  });
});

test("Measured sauté oil counts while variable frying oil does not", () => {
  const changeOil = (recipe, amount) => ({
    ...recipe,
    pantryItems: recipe.pantryItems.map((item) => item.name === "Mantika" ? { ...item, amount } : item),
  });
  const upo = recipeFor("ginisang-upo");
  const base = calculateRecipeNutrition(upo);
  const extraOil = calculateRecipeNutrition(changeOil(upo, "2 tbsp"));

  assert.equal(extraOil.calories - base.calories, 60);
  assert.ok(Math.abs(extraOil.fat - base.fat - 6.8) < 0.11);

  const bangus = recipeFor("pritong-bangus");
  assert.deepEqual(calculateRecipeNutrition(bangus), calculateRecipeNutrition(changeOil(bangus, "2 cups")));
});

test("The estimates count measured sauté oil used for sarciado sauce and torta filling", () => {
  for (const [id, sauteOilMl] of [
    ["sarciadong-tilapia", 10],
    ["sarciadong-galunggong", 10],
    ["tortang-giniling", 5],
    ["tortang-talong", 0],
  ]) {
    const recipe = recipeFor(id);
    const withoutOil = {
      ...recipe,
      pantryItems: recipe.pantryItems.filter((item) => item.name !== "Mantika"),
    };
    const full = calculateRecipeNutrition(recipe);
    const reduced = calculateRecipeNutrition(withoutOil);
    const expectedCalories = 884 * (13.6 / 15) * sauteOilMl / 100 / 2;

    assert.ok(Math.abs(full.calories - reduced.calories - expectedCalories) < 1);
    assert.equal(recipeNutritionNote(recipe), "Absorbed frying oil excluded");
  }
});
