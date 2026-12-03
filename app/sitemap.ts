import type { MetadataRoute } from "next";
import { RECIPES } from "@/lib/recipes";
import { siteUrl } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/ulam", "/prices", "/linggo", "/about", ...RECIPES.map(recipe => "/ulam/" + recipe.id)];
  return paths.map(path => ({ url: new URL(path, siteUrl).href }));
}
