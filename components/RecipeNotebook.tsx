import type { ReactNode } from "react";
import type { Basket, BasketRow } from "@/lib/basket";
import { getProteinType, type Recipe } from "@/lib/recipes";
import { EditRecipeButton } from "./PersonalRecipeEditor";

const pangGisa = ["Bawang", "Sibuyas", "Luya", "Kamatis", "Mantika"];

function notebookGroups(recipe: Recipe, basket: Basket, rows: BasketRow[]) {
  const sauteSteps = recipe.steps.filter((step) => /\bigisa\b/i.test(step)).join(" ").toLocaleLowerCase("fil");
  if (!basket.personal && sauteSteps) {
    const base = pangGisa.filter((name) => sauteSteps.includes(name.toLocaleLowerCase("fil")) ||
      (name === "Kamatis" && recipe.id.startsWith("ginisang-") && recipe.ingredients.some((i) => i.name === name))
    ).flatMap((name) => rows.filter((row) => row.name === name));
    const rest = rows.filter((row) => !base.includes(row));
    if (base.length && rest.length) {
      const gulay = getProteinType(recipe) === "veggie" &&
        rest.every((row) => row.section !== "Karne" && row.section !== "Isda" && row.name !== "Bigas");
      return [{ title: "Pang-gisa", rows: base }, { title: gulay ? "Gulay at timpla" : "Iba pang sangkap", rows: rest }];
    }
  }
  const pantryNames = new Set(recipe.pantryItems.map((item) => item.name));
  const main = rows.filter((row) => !pantryNames.has(row.name));
  const seasoning = rows.filter((row) => pantryNames.has(row.name));
  if (main.length && seasoning.length && !basket.personal) {
    return [{ title: "Pangunahing sangkap", rows: main }, { title: "Pangluto at panimpla", rows: seasoning }];
  }
  return [{ title: "Mga sangkap", rows }];
}

export function RecipeNotebook({ basket, rows, recipe, checklist, ingredientRow }: {
  basket: Basket;
  rows: BasketRow[];
  recipe: Recipe;
  checklist: boolean;
  ingredientRow: (row: BasketRow) => ReactNode;
}) {
  const editRecipe = <EditRecipeButton recipe={recipe} personal={!!basket.personal} />;
  return (
    <div className="recipe-notebook" lang="fil">
      {checklist && <div className="notebook-heading">
        <h3>I-check ang meron ka na</h3>
        {editRecipe}
      </div>}
      <div className="notebook-page">
        {notebookGroups(recipe, basket, rows).map((group, index) => (
          <section key={group.title} aria-label={group.title}>
            {!checklist && index === 0 ? (
              <div className="notebook-heading cookbook-ingredient-heading">
                <h4>{group.title}</h4>
                {editRecipe}
              </div>
            ) : <h4>{group.title}</h4>}
            <ul className="notebook-lines">{group.rows.map(ingredientRow)}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}
