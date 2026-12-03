"use client";

import Image from "next/image";
import { KitchenPageHeader } from "@/components/KitchenPageHeader";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowDownUp, ArrowRight, BookOpen, ChevronDown, Heart, MapPin, Refrigerator, Search, SlidersHorizontal, Soup, X } from "lucide-react";
import { useKitchen } from "@/components/Kitchen";
import { DateLabel, Frame } from "@/components/KitchenShell";
import { AddRecipeToCart, RecipeCart } from "@/components/HomeCart";
import { MealCard } from "@/components/MealCard";
import { OnePurchase } from "@/components/MealChoices";
import { costBasket, pesos, type Basket } from "@/lib/basket";
import { dishPhoto } from "@/lib/dish-photos";
import { compareBaskets } from "@/lib/household";
import { stickerPath } from "@/lib/pantry-stickers";
import { matchesProteinFilter, PROTEIN_TABS, type ProteinFilter } from "@/lib/protein-tabs";
import { RECIPES } from "@/lib/recipes";
import { regions } from "@/lib/regions";
import { SERVING_BANDS } from "@/lib/servings";
import "./catalog.css";

const recipes = new Map(RECIPES.map((recipe) => [recipe.id, recipe]));
const collections = [
  { key: "all", label: "All recipes" },
  { key: "week", label: "Available today" },
  { key: "fav", label: "Favorites" },
];
const purchases = [
  { key: "", label: "Any number" },
  { key: "zero", label: "Nothing to buy" },
  { key: "one", label: "One ingredient left" },
];

function focusDish(id: string) {
  const trigger = document.getElementById("dish-" + id);
  trigger?.focus({ preventScroll: true });
  trigger?.scrollIntoView({ block: "start", behavior: "instant" });
}

export default function Catalog() {
  return (
    <Suspense fallback={<RecipeIndex />}>
      <CatalogContent />
    </Suspense>
  );
}

function RecipeIndex() {
  return (
    <main id="main-content" className="k-app k-wrap cookbook-layout cookbook-public-index">
      <h1>Lahat ng Ulam</h1>
      <p>Mga sangkap at paraan ng pagluluto para sa {RECIPES.length} ulam.</p>
      <ul>{RECIPES.map(recipe => <li key={recipe.id}><Link prefetch={false} href={"/ulam/" + recipe.id}>{recipe.name}</Link></li>)}</ul>
    </main>
  );
}

function CatalogContent() {
  const params = useSearchParams();
  const linkedDish = params.get("ulam") || "";
  const onePurchaseLink = params.get("tingi") === "1";
  const search = useRef<HTMLInputElement>(null);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const { home, update, baskets, ready, daily, market, band, today, ingredientCatalog } = useKitchen();
  const [cleared, setCleared] = useState("");
  const terms = params.toString() !== cleared ? params.getAll("sangkap").filter((n) => ingredientCatalog.has(n)) : [];
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ProteinFilter>("lahat");
  const [group, setGroup] = useState("all");
  const [costFilter, setCostFilter] = useState("");
  const [open, setOpen] = useState(linkedDish);
  const [sort, setSort] = useState("price");
  const [editing, setEditing] = useState<{ basket: Basket; eligible: boolean } | null>(null);

  useEffect(() => {
    if (ready && linkedDish) {
      setOpen(linkedDish);
      focusDish(linkedDish);
    }
  }, [ready, linkedDish]);
  useEffect(() => {
    if (ready && onePurchaseLink && !filterDialog.current?.open) filterDialog.current?.showModal();
  }, [ready, onePurchaseLink]);

  const eligibleIds = new Set(daily?.eligible.map((b) => b.recipeId));
  const needle = query.trim().toLocaleLowerCase("fil");
  // Keep the open recipe in its browsing position while its displayed quantities and price update.
  const browsingBasket = (b: Basket) => editing?.basket.recipeId === open && b.recipeId === open ? editing.basket : b;
  const matching = baskets.filter((current) => {
    const b = browsingBasket(current);
    const eligible = editing && b === editing.basket ? editing.eligible : eligibleIds.has(b.recipeId);
    return ((current.personal && current.recipeId === linkedDish) || !current.rows.some((row) => home.avoided.includes(row.name))) &&
    (!terms.length || b.rows.some((row) => terms.includes(row.name))) &&
    b.name.toLocaleLowerCase("fil").includes(needle) &&
    (!costFilter || (eligible &&
      (costFilter === "zero" ? b.cents === 0 : b.rows.filter((row) => row.shortage > 0).length === 1))) &&
    (group === "all" || (group === "fav" ? home.favorites.includes(b.recipeId) : eligible));
  });
  const visible = matching.filter((b) => matchesProteinFilter(recipes.get(b.recipeId)!, tab))
    .sort(sort === "az" ? (a, b) => a.name.localeCompare(b.name) : (a, b) => compareBaskets(browsingBasket(a), browsingBasket(b)));
  const recipeCount = `${visible.length} ${visible.length === 1 ? "recipe" : "recipes"}`;
  const extraFilters = Number(group !== "all") + Number(!!costFilter);
  const hasBrowseFilters = extraFilters > 0 || terms.length > 0 || tab !== "lahat" || !!needle;
  const excludedByKitchen = !hasBrowseFilters && home.avoided.length > 0 && !visible.length;
  const avoidedDish = linkedDish && baskets.find(b => b.recipeId === linkedDish && !b.personal && b.rows.some(row => home.avoided.includes(row.name)));
  const stockCount = Object.keys(home.stock).length;

  function resetBrowse() {
    setEditing(null);
    setGroup("all");
    setCostFilter("");
    setTab("lahat");
    setQuery("");
    setCleared(params.toString());
  }
  function openDish(id: string) {
    filterDialog.current?.close();
    resetBrowse();
    setOpen(id);
    requestAnimationFrame(() => focusDish(id));
  }
  function chooseCategory(category: ProteinFilter) {
    setEditing(null);
    setTab(category);
    const heading = document.getElementById("cookbook-count");
    if (heading && heading.getBoundingClientRect().top < 0) {
      document.getElementById("main-content")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  return (
    <Frame>
      <KitchenPageHeader title={<>Lahat ng <em>Ulam</em></>}
        detail={market && <><MapPin size={15} aria-hidden="true" /> Presyo sa {regions[market.region || "ncr"]} <span aria-hidden="true">·</span> <DateLabel day={market.date} /></>}
        art={["ginataang-kalabasa", "adobong-manok"].map(id => {
          const photo = dishPhoto(id);
          return photo && <Image key={id} src={photo.src} width={200} height={200} sizes="(max-width: 600px) 100px, 190px" alt="" priority={id === "adobong-manok"} />;
        })}
      />

      <main id="main-content" tabIndex={-1} className="k-wrap cookbook-layout">
        <div className="cookbook-tools" lang="en" role="search" aria-label="Recipe catalog">
          <label className="cookbook-search">
            <Search size={19} aria-hidden="true" />
            <input type="search" ref={search} aria-label="Search recipes" placeholder="Search recipes"
              value={query} onChange={(event) => { setEditing(null); setQuery(event.target.value); }} />
          </label>
          <button type="button" className="cookbook-filter-button" aria-haspopup="dialog"
            onClick={() => { setEditing(null); filterDialog.current?.showModal(); }}>
            <SlidersHorizontal size={17} aria-hidden="true" /><span>Filters</span>{extraFilters > 0 && <b>{extraFilters}</b>}
          </button>
        </div>

        <section className="cookbook-index" aria-labelledby="cookbook-index-title">
          <div className="cookbook-index-head">
            <h2 id="cookbook-index-title">Uri ng ulam</h2>
            <Link href="/pantry" className="cookbook-fridge">
              <Refrigerator size={16} aria-hidden="true" />
              {stockCount ? `${stockCount} sangkap sa ref` : "Ano ang nasa ref mo?"}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="protein-filters cookbook-categories" role="group" aria-labelledby="cookbook-index-title">
            {PROTEIN_TABS.map((category) => (
              <button type="button" key={category.key} aria-pressed={tab === category.key} onClick={() => chooseCategory(category.key)}>
                {category.ingredient ? <Image src={stickerPath(category.ingredient)} alt="" width={28} height={28} unoptimized />
                  : <BookOpen size={16} aria-hidden="true" />}
                <span>{category.label}</span>
                {ready && <small>{matching.filter((b) => matchesProteinFilter(recipes.get(b.recipeId)!, category.key)).length}</small>}
              </button>
            ))}
          </div>
        </section>

        <section className="cookbook-results" aria-labelledby="cookbook-count">
          <div className="cookbook-results-head" lang="en">
            <h2 id="cookbook-count" aria-live="polite" aria-atomic="true">{ready ? recipeCount : "Loading recipes…"}
              {ready && <> <small>Estimated cost for {band.people.replace("-", "–")} people</small></>}
            </h2>
            <label className="cookbook-sort">
              <ArrowDownUp size={15} aria-hidden="true" />
              <select aria-label="Sort recipes" value={sort} onChange={(e) => { setEditing(null); setSort(e.target.value); }}>
                <option value="price">Lowest price first</option><option value="az">Name (A–Z)</option>
              </select>
              <ChevronDown size={13} aria-hidden="true" />
            </label>
          </div>
          {(extraFilters > 0 || terms.length > 0 || home.avoided.length > 0) && (
            <div className="cookbook-applied" lang="en" aria-label="Active filters">
              {group !== "all" && <button type="button" onClick={() => setGroup("all")} aria-label={"Remove " + collections.find((g) => g.key === group)?.label + " filter"}>
                {collections.find((g) => g.key === group)?.label} <X size={13} aria-hidden="true" /></button>}
              {costFilter && <button type="button" onClick={() => setCostFilter("")} aria-label={"Remove " + purchases.find((p) => p.key === costFilter)?.label + " filter"}>
                {purchases.find((p) => p.key === costFilter)?.label} <X size={13} aria-hidden="true" /></button>}
              {terms.length > 0 && <button type="button" onClick={() => setCleared(params.toString())}>With {terms.join(" or ")} <X size={13} aria-hidden="true" /><span className="sr-only">, remove filter</span></button>}
              {home.avoided.length > 0 && <Link href="/pantry">{home.avoided.length <= 2
                ? "Avoiding " + home.avoided.join(", ") : "Avoiding " + home.avoided.length + " ingredients"}</Link>}
            </div>
          )}
          {ready && avoidedDish && <p className="cookbook-applied" role="status" lang="en">
            {avoidedDish.name} includes an ingredient you avoid.
            <Link href={"/ulam/" + avoidedDish.recipeId}>Read the original recipe</Link>
          </p>}
          {ready && visible.length > 0 && (
            <ul className="cookbook-list" aria-label="Mga recipe">
              {visible.map((b) => {
                const photo = dishPhoto(b.recipeId);
                const isOpen = open === b.recipeId;
                const favorite = home.favorites.includes(b.recipeId);
                const matched = terms.length ? b.rows.filter((row) => terms.includes(row.name)) : [];
                const before = matched.length && market?.previous ? costBasket(
                  recipes.get(b.recipeId)!, band.multiplier, home, market.previous.prices,
                  market.previous.date, home.extras[b.recipeId], today,
                ) : null;
                const saving = matched.reduce((sum, row) => {
                  const old = before?.rows.find((r) => r.name === row.name)?.cents;
                  return sum + (row.cents != null && old != null ? old - row.cents : 0);
                }, 0);
                const owned = b.rows.filter((row) => row.shortage === 0).length;
                return (
                  <li key={b.recipeId} className="cookbook-entry" data-open={isOpen || undefined}>
                    <button id={"dish-" + b.recipeId} className="cookbook-dish" type="button"
                      aria-expanded={isOpen} aria-controls={"recipe-" + b.recipeId}
                      onClick={() => { setEditing(null); setOpen(isOpen ? "" : b.recipeId); }}>
                      {photo ? <Image src={photo.src} className="cookbook-photo" width={80} height={80}
                        sizes="(max-width: 600px) 60px, 80px" alt="" />
                        : <Soup className="cookbook-photo" size={55} aria-hidden="true" />}
                      <span className="cookbook-dish-text">
                        <strong>{b.name}{favorite && !isOpen && <Heart size={14} fill="currentColor" aria-label="Paborito" />}</strong>
                        <small>{b.rows.length} sangkap{owned > 0 && ` · ${owned} nasa ref`}</small>
                        {matched.map((row) => <small key={row.name}>{row.name} · {row.shortage === 0 ? "sapat sa ref" : row.cents === null ? "walang presyo" : pesos(row.cents) + " ang bibilhin"}</small>)}
                        {saving > 0 && <small>Mas mura ng {pesos(saving)} ang sangkap mula sa nakaraang tala.</small>}
                        {b.cents === null && <small>Kulang ang presyo ng {b.rows.filter((r) => r.cents === null).map((r) => r.name).join(", ")}</small>}
                      </span>
                      <span className="cookbook-estimate" data-missing={b.cents === null || undefined}>
                        {b.cents === null ? "Walang presyo" : <><span className="sr-only">Tantiyang gastos </span>{pesos(b.cents)}</>}
                      </span>
                      <ChevronDown className="cookbook-chevron" size={16} aria-hidden="true" />
                    </button>
                    {isOpen && (
                      <button type="button" className="cookbook-favorite" lang="en" aria-label={`Favorite ${b.name}`}
                        aria-pressed={favorite} title={favorite ? "Remove from favorites" : "Save to favorites"}
                        onClick={() => void update(h => ({
                          ...h,
                          favorites: h.favorites.includes(b.recipeId)
                            ? h.favorites.filter(id => id !== b.recipeId)
                            : [...h.favorites, b.recipeId],
                        }))}>
                        <Heart size={18} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
                      </button>
                    )}
                    <div id={"recipe-" + b.recipeId} hidden={!isOpen}>
                      {isOpen && <MealCard basket={b} catalog
                        onEditOptions={() => setEditing(active => active?.basket.recipeId === b.recipeId
                          ? active : { basket: b, eligible: eligibleIds.has(b.recipeId) })}
                        shoppingAction={<AddRecipeToCart basket={b} />} />}
                      <Link className="cookbook-permalink" prefetch={false} href={"/ulam/" + b.recipeId}>
                        Recipe page <ArrowRight size={14} aria-hidden="true" /><span className="sr-only"> · {b.name}</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {ready && !visible.length && (
            <div className="cookbook-empty" lang="en">
              <Search size={28} aria-hidden="true" />
              <h3>{group === "fav" && !home.favorites.length ? "No favorites yet" : "No matching recipes"}</h3>
              <p>{excludedByKitchen ? "Every recipe includes an ingredient you avoid."
                : group === "fav" && !home.favorites.length ? "Open a recipe and tap the heart to save it here."
                : costFilter === "zero" ? "Try showing recipes that need one more ingredient."
                : costFilter === "one" ? "Try a different number of ingredients to buy."
                : "Try another dish name or change your filters."}</p>
              {excludedByKitchen ? <Link className="cookbook-filter-button" href="/pantry">Open fridge</Link>
                : <button type="button" className="cookbook-filter-button" onClick={() => { resetBrowse(); search.current?.focus(); }}>Show all recipes</button>}
            </div>
          )}
        </section>
      </main>

      <RecipeCart />
      <dialog ref={filterDialog} className="editor-surface cookbook-dialog" lang="en" aria-labelledby="cookbook-filter-title"
        onClick={(event) => { if (event.target === event.currentTarget) filterDialog.current?.close(); }}>
        <div className="cookbook-dialog-inner">
          <header><h2 id="cookbook-filter-title">Filters</h2>
            <button type="button" className="cookbook-close" aria-label="Close filters" onClick={() => filterDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          </header>
          <div className="editor-scroll cookbook-options">
            <fieldset><legend>How many people?</legend><div className="cookbook-bands">
              {SERVING_BANDS.map((size) => <label key={size.key}><input type="radio" name="catalog-servings"
                checked={size.key === band.key} onChange={() => void update((h) => ({ ...h, band: size.key }))} />
                <span>{size.people.replace("-", "–")}</span></label>)}
            </div></fieldset>
            <fieldset><legend>Recipes</legend><div>{collections.map((option) => <label key={option.key}>
              <input type="radio" name="catalog-collection" checked={group === option.key} onChange={() => setGroup(option.key)} />
              <span>{option.label}</span></label>)}</div></fieldset>
            <fieldset><legend>Ingredients to buy</legend><div>{purchases.map((option) => <label key={option.key}>
              <input type="radio" name="catalog-purchases" checked={costFilter === option.key} onChange={() => setCostFilter(option.key)} />
              <span>{option.label}</span></label>)}</div></fieldset>
            {ready && <OnePurchase eligible={daily?.eligible || []} expanded={onePurchaseLink} openDish={openDish} />}
            <Link className="cookbook-dialog-fridge" href="/pantry"><Refrigerator size={16} aria-hidden="true" />
              Open fridge <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
          <footer className="editor-footer">
            {hasBrowseFilters &&
              <button type="button" className="cookbook-reset" onClick={resetBrowse}>Clear filters</button>}
            <button type="button" className="editor-action" onClick={() => filterDialog.current?.close()}>
              View {recipeCount} <ArrowRight size={15} aria-hidden="true" />
            </button>
          </footer>
        </div>
      </dialog>
    </Frame>
  );
}
