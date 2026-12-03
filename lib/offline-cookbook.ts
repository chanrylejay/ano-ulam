import { cookingAmount, pesos, purchaseAmount, type Basket } from "./basket";
import { cookingSteps } from "./recipe-options";
import { RECIPES } from "./recipes";

export function downloadFile(name: string, body: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Construct text nodes so household prices and ingredient names remain plain text.
export function downloadCookbook(
  baskets: Basket[],
  day: string,
  market: string,
  priceDate: string,
  servings: string,
  eligible: Set<string>,
) {
  const doc = document.implementation.createHTMLDocument("Ma, Ano Ulam? · Offline na resipe");
  doc.documentElement.lang = "fil";
  doc.head.insertAdjacentHTML(
    "afterbegin",
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
  );
  function add<K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, words?: string) {
    const el = doc.createElement(tag);
    if (words) el.textContent = words;
    parent.append(el);
    return el;
  }
  add(
    "style",
    doc.head,
    "*{box-sizing:border-box}body{margin:0 auto;padding:1rem;max-width:44rem;background:#fffbeb;color:#31271f;font:1rem/1.5 system-ui,sans-serif}h1{color:#9a3412}details{margin:.65rem 0;padding:.85rem 1rem;background:white;border:1px solid #eedbc3;border-radius:12px}summary{font-weight:700;cursor:pointer}label{display:block;margin:.5rem 0}input[type=search]{width:100%;padding:.65rem;font:inherit}input[type=checkbox]{margin-right:.6rem}li{margin:.4rem 0}p{overflow-wrap:anywhere}",
  );
  add("h1", doc.body, "Ma, Ano Ulam?");
  add(
    "p",
    doc.body,
    "Kopya noong " +
      day +
      " · " +
      servings +
      " · " +
      market +
      (priceDate ? " · Tala ng DA " + priceDate : "") +
      ". Ang mga halaga at pasok na ulam ay para sa araw ng pag-save. Sa website itala ang binili at niluto.",
  );
  const search = add("input", add("label", doc.body, "Hanapin ang ulam "));
  search.type = "search";
  const count = add("p", doc.body, baskets.length + " resipe");
  count.setAttribute("role", "status");
  for (const basket of baskets) {
    const recipe = RECIPES.find((r) => r.id === basket.recipeId)!;
    const fold = add("details", doc.body);
    fold.dataset.name = basket.name.toLocaleLowerCase();
    add(
      "summary",
      fold,
      basket.name + " · " + (basket.cents === null ? "Kulang ang presyo" : pesos(basket.cents)),
    );
    add(
      "p",
      fold,
      eligible.has(recipe.id)
        ? "Pasok sa badyet at linggo noong " + day
        : "Kasama sa katalogo. Tingnan ang bagong mungkahi sa website.",
    );
    add("h2", fold, "Gagamitin at bibilhin");
    for (const row of basket.rows) {
      const line = add("label", fold);
      const check = add("input", line);
      check.type = "checkbox";
      line.append(
        row.name +
          " · sa luto " +
          cookingAmount(recipe, row, basket.multiplier) +
          " · " +
          (row.shortage === 0
            ? "sapat sa pantry"
            : row.cents === null
              ? "walang presyo"
              : row.purchases.map((p) => purchaseAmount(p, row.unit)).join(" + ") + " · " + pesos(row.cents)),
      );
      if (row.purchases.length)
        add(
          "small",
          line,
          " (" + row.purchases.map((p) => p.offer.source + " · " + p.offer.date).join(", ") + ")",
        );
    }
    add("h2", fold, basket.personal ? "Mga hakbang ng orihinal na recipe" : "Paano magluto");
    const steps = add("ol", fold);
    for (const step of cookingSteps(recipe, basket)) {
      const line = add("label", add("li", steps));
      const check = add("input", line);
      check.type = "checkbox";
      line.append(step);
    }
  }
  add(
    "script",
    doc.body,
    `const search = document.querySelector('input[type=search]');
    search.addEventListener('input', () => {
      let visible = 0;
      for (const dish of document.querySelectorAll('details')) {
        dish.hidden = !dish.dataset.name.includes(search.value.trim().toLowerCase());
        if (!dish.hidden) visible++;
      }
      document.querySelector('[role=status]').textContent = visible + ' resipe';
    });`,
  );
  downloadFile(
    "ano-ulam-" + day + ".html",
    "<!doctype html>\n" + doc.documentElement.outerHTML,
    "text/html;charset=utf-8",
  );
}
