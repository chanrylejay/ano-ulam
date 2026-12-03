import type { Recipe } from "./recipes.ts";

type Swap = {
  id: string;
  from: string;
  to: string;
  recipes: string[];
  ratio: number;
  directions: [RegExp, string][];
};

// Explicit recipe variants keep the original dish ID for the weekly rotation.
export const swaps: Swap[] = [
  {
    id: "nilaga-pechay",
    from: "Repolyo",
    to: "Pechay",
    ratio: 1,
    recipes: ["nilagang-baboy", "beef-nilaga"],
    directions: [[/repolyo at, kung napili, ang pechay/gi, "pechay"]],
  },
  {
    id: "gata-repolyo",
    from: "Pechay",
    to: "Repolyo",
    ratio: 1,
    recipes: ["ginataang-tilapia"],
    directions: [[/ang pechay/i, "ang manipis na hiniwang repolyo"]],
  },
  {
    id: "tinola-papaya",
    from: "Sayote",
    to: "Berdeng papaya",
    ratio: 1,
    recipes: ["tinolang-manok"],
    directions: [[/\bsayote\b/gi, "berdeng papaya"]],
  },
  {
    id: "sopas-mantika",
    from: "Margarine",
    to: "Mantika",
    ratio: 5 / 4.7,
    recipes: ["sopas"],
    directions: [[/margarine/gi, "mantika"]],
  },
  {
    id: "adobo-paminta",
    from: "Pamintang buo",
    to: "Paminta",
    ratio: 0.5,
    recipes: ["adobong-manok", "adobong-baboy"],
    directions: [[/pamintang buo/gi, "giniling na paminta"]],
  },
];

export const sides = {
  kamatis: { name: "Hiniwang kamatis", ingredient: "Kamatis", grams: 150 },
  pechay: { name: "Nilagang pechay", ingredient: "Pechay", grams: 150 },
};
export type SideId = keyof typeof sides;
export const isSide = (value: unknown): value is SideId => value === "kamatis" || value === "pechay";
export function recipeSwap(recipeId: string, id?: string) {
  return swaps.find((s) => s.id === id && s.recipes.includes(recipeId));
}
export function cookingSteps(
  recipe: Recipe,
  basket: { swapId?: string; side?: SideId; rows?: { name: string }[] },
) {
  const swap = recipeSwap(recipe.id, basket.swapId);
  const steps = recipe.steps.map((step) =>
    swap
      ? swap.directions.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), step)
      : step,
  );
  if (
    recipe.pantryItems.some((p) => p.name === "Atsuete oil") &&
    basket.rows?.some((r) => r.name === "Atsuete powder") &&
    !basket.rows.some((r) => r.name === "Atsuete oil")
  ) {
    steps.unshift(
      "Para sa atsuete oil, painitin ang mantika at ihalo ang atsuete powder bago ito gamitin na pampahid.",
    );
  }
  if (basket.side === "kamatis") steps.push("Hugasan at hiwain ang kamatis. Ihain sa tabi ng ulam.");
  if (basket.side === "pechay")
    steps.push("Hugasan at pakuluan sandali ang pechay sa tubig hanggang lumambot. Patuluin at ihain.");
  return steps;
}
