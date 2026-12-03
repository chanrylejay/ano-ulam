"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, CookingPot } from "lucide-react";
import { cookingAmount, type Basket } from "@/lib/basket";
import { cookingSteps } from "@/lib/recipe-options";
import type { Recipe } from "@/lib/recipes";

export function CookingSteps({
  recipe,
  basket,
  forTrip = false,
  inline = false,
  children,
}: {
  recipe: Recipe;
  basket: Basket;
  forTrip?: boolean;
  inline?: boolean;
  children?: ReactNode;
}) {
  const steps = cookingSteps(recipe, basket);
  const details = useRef<HTMLDetailsElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (forTrip && details.current && window.location.hash === "#luto") {
      details.current.open = true;
      details.current.querySelector("summary")?.focus({ preventScroll: true });
      details.current.scrollIntoView({ block: "start" });
    }
  }, [forTrip, basket.recipeId]);
  const amounts = (
    <ul className="cooking-amounts">
      {basket.rows.map((row) => (
        <li key={row.name}>
          <span>{row.name}</span>
          <b>{cookingAmount(recipe, row, basket.multiplier)}</b>
        </li>
      ))}
    </ul>
  );
  const directions = (
    <>
      {basket.personal ? <h3>Mga hakbang ng orihinal na recipe</h3> : inline && <h3>Mga hakbang</h3>}
      <ol className="steps" lang="fil">
        {steps.map((s, i) => (
          <li key={i} className={!inline && i < step ? "done" : undefined}>
            {s}
          </li>
        ))}
      </ol>
      {!inline && <button type="button" className="secondary" onClick={() => setStep(step < steps.length ? step + 1 : 0)}>
        {step < steps.length ? "Tapos ang hakbang " + (step + 1) : "Ulitin ang mga hakbang"}
      </button>}
    </>
  );

  if (inline) {
    return (
      <div id={"luto-" + recipe.id} className="cooking-steps recipe-directions">
        <details className="cooking-ingredients">
          <summary lang="en">
            <CookingPot size={18} aria-hidden="true" />
            <span>Ingredients for cooking <span className="cooking-count">({basket.rows.length})</span></span>
            <ChevronDown className="cooking-chevron" size={16} aria-hidden="true" />
          </summary>
          {amounts}
        </details>
        {directions}
        {children}
      </div>
    );
  }
  return (
    <details
      id={forTrip ? "luto" : "luto-" + recipe.id}
      ref={details}
      className="fold cooking-steps"
      open={forTrip && basket.cents === 0 ? true : undefined}
    >
      <summary>👨‍🍳 Paano Magluto?</summary>
      <h3>Gagamitin sa pagluluto</h3>
      {amounts}
      {directions}
      {children}
    </details>
  );
}
