// ═══════════════════════════════════════════════════════════
// Protein tabs — ONE home for the category row
// ═══════════════════════════════════════════════════════════
// The homepage and /ulam both render this row. A second hardcoded copy drifts
// the moment a category is added, and the two pages then disagree about what
// "Gulay" means. Everything category-shaped goes through here.
//
// Egg dishes keep their category for recipe illustrations and appear under All.

import { getProteinType, type Recipe } from "@/lib/recipes";

export type ProteinFilter = "lahat" | "fish" | "chicken" | "pork" | "beef" | "egg" | "veggie";

export interface ProteinTab {
  key: ProteinFilter;
  label: string;
  /** Emoji alone, for compact list rows where a tab does not fit. */
  emoji: string;
  /** Local ingredient name for the pantry illustration. */
  ingredient?: string;
}

const proteinCategories: ProteinTab[] = [
  { key: "lahat", label: "All", emoji: "🍽️" },
  { key: "fish", label: "Isda", emoji: "🐟", ingredient: "Bangus" },
  { key: "chicken", label: "Manok", emoji: "🍗", ingredient: "Chicken" },
  { key: "pork", label: "Baboy", emoji: "🥩", ingredient: "Pork" },
  { key: "beef", label: "Beef", emoji: "🐄", ingredient: "Beef" },
  { key: "egg", label: "Itlog", emoji: "🥚", ingredient: "Itlog" },
  { key: "veggie", label: "Gulay", emoji: "🥬", ingredient: "Pechay" },
];

export const PROTEIN_TABS = proteinCategories.filter(category => category.key !== "egg");

export function matchesProteinFilter(recipe: Recipe, filter: ProteinFilter): boolean {
  return filter === "lahat" || getProteinType(recipe) === filter;
}

/** The emoji for a recipe's own category. Falls back to a plate, never blank. */
export function proteinEmoji(recipe: Recipe): string {
  const type = getProteinType(recipe);
  return proteinCategories.find((t) => t.key === type)?.emoji ?? "🍽️";
}
