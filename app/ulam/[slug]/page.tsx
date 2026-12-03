import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Users } from "lucide-react";
import { Footer } from "@/components/Footer";
import { KitchenPageHeader } from "@/components/KitchenPageHeader";
import { dishPhoto } from "@/lib/dish-photos";
import { recipeIntroduction } from "@/lib/dish-reason";
import { RECIPES, pantryRole, type Recipe } from "@/lib/recipes";
import { jsonLd, pageMetadata, siteName, siteUrl } from "@/lib/site-metadata";
import "./recipe.css";

type Props = { params: { slug: string } };
const recipes = new Map(RECIPES.map(recipe => [recipe.id, recipe]));
export const dynamicParams = false;

export function generateStaticParams() {
  return RECIPES.map(recipe => ({ slug: recipe.id }));
}

function getRecipe(slug: string) {
  const recipe = recipes.get(slug);
  if (!recipe) notFound();
  return recipe;
}

export function generateMetadata({ params }: Props) {
  const recipe = getRecipe(params.slug);
  return pageMetadata("/ulam/" + recipe.id, recipe.name + " Recipe", recipeIntroduction(recipe),
    { image: dishPhoto(recipe.id)?.src, imageAlt: recipe.name });
}

function ingredientLines(recipe: Recipe) {
  const lines = recipe.ingredients.map(item => ({ name: item.name, amount: item.amount, optional: item.optional }));
  for (const item of recipe.pantryItems) {
    const role = pantryRole(recipe, item.name);
    if (role !== "hidden" && !lines.some(line => line.name === item.name)) {
      lines.push({ name: item.name, amount: item.amount, optional: role === "optional" });
    }
  }
  return lines;
}

export default function PublicRecipe({ params }: Props) {
  const recipe = getRecipe(params.slug);
  const photo = dishPhoto(recipe.id);
  const url = siteUrl + "/ulam/" + recipe.id;
  const intro = recipeIntroduction(recipe);
  const ingredients = ingredientLines(recipe);
  const cookingLiquids = recipe.pantryItems.filter(item => pantryRole(recipe, item.name) === "hidden");
  const structuredRecipe = {
    "@context": "https://schema.org", "@type": "Recipe", "@id": url + "#recipe", url,
    name: recipe.name, description: intro, inLanguage: "fil", recipeCuisine: "Filipino",
    author: { "@type": "Organization", name: siteName, url: siteUrl + "/about" },
    ...(photo && { image: [siteUrl + photo.src] }),
    recipeYield: recipe.servings,
    recipeIngredient: [
      ...ingredients.map(item => `${item.amount} ${item.name}${item.optional ? " (opsyonal)" : ""}`),
      ...cookingLiquids.map(item => `${item.amount} ${item.name}`),
    ],
    recipeInstructions: recipe.steps.map((step, i) => ({ "@type": "HowToStep", text: step, url: url + "#hakbang-" + (i + 1) })),
  };
  return (
    <div className="k-app min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredRecipe) }} />
      <KitchenPageHeader title={recipe.name} variant="plate"
        detail={<><Users size={16} aria-hidden="true" /> Para sa {recipe.servings}</>}
        art={photo && <Image src={photo.src} width={180} height={180} sizes="(max-width: 600px) 90px, 170px" alt="" priority />} />
      <main id="main-content" tabIndex={-1} className="k-wrap kitchen-paper public-recipe">
        <nav aria-label="Breadcrumb"><ol>
          <li><Link href="/ulam">Lahat ng Ulam</Link></li>
          <li aria-current="page">{recipe.name}</li>
        </ol></nav>
        <p className="public-recipe-intro">{intro}</p>
        <Link className="recipe-planner-link" href={"/ulam?ulam=" + recipe.id + "#dish-" + recipe.id}>
          Tingnan ang gastos at i-edit ang recipe <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <section className="paper-panel" aria-labelledby="ingredients">
          <h2 id="ingredients">Mga sangkap</h2>
          <ul>{ingredients.map(item => <li key={item.name}>
            <span>{item.name}{item.optional && <small> · opsyonal</small>}</span><span>{item.amount}</span>
          </li>)}</ul>
        </section>
        <section className="paper-panel" aria-labelledby="method">
          <h2 id="method">Paano magluto</h2>
          {cookingLiquids.map(item => <p key={item.name} className="recipe-liquid">
            {item.name} sa pagluluto · <strong>{item.amount}</strong>
          </p>)}
          <ol className="recipe-method">{recipe.steps.map((step, i) =>
            <li id={"hakbang-" + (i + 1)} key={i}>{step}</li>)}</ol>
        </section>
      </main>
      <Footer catalog />
    </div>
  );
}
