import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Search } from "lucide-react";
import { useKitchen } from "@/components/Kitchen";
import { pesos, showQty, type Need } from "@/lib/basket";
import { matchesIngredient } from "@/lib/meal-finder";
import { englishPantryName, everydayIngredients, pantryGroup, stickerPath } from "@/lib/pantry-stickers";
import { groceryItem, setGroceryInCart, type ShoppingItem } from "@/lib/shopping-list";
import type { Trip } from "@/lib/household";
import { IngredientCartIcon, MarketItem } from "./MarketItem";

type DishList = { key: string; trip: Trip; items: ShoppingItem[] };
type OnAdd = (source: HTMLImageElement | null, signal: AbortSignal) => void;
const aisles = ["All", "Gulay", "Karne", "Grocery"] as const;
const everydayOrder = new Map(everydayIngredients.map((name, index) => [name, index]));

const phoneBatch = 12;

function GroceryButton({ item, inCart, day, onAdd, beyondPage }: {
  item: ReturnType<typeof groceryItem>; inCart: boolean; day: string; onAdd: OnAdd; beyondPage: boolean;
}) {
  const { update } = useKitchen();
  const packId = useId();
  const action = inCart ? "Remove " + item.name + " from cart" : "Add " + item.name + " to cart";
  const sticker = useRef<HTMLImageElement>(null);
  const flight = useRef<AbortController | null>(null);
  useEffect(() => () => flight.current?.abort(), []);
  return <li data-beyond-page={beyondPage || undefined}>
    <button type="button" className="market-grocery" aria-pressed={inCart}
      aria-label={action} aria-describedby={packId} title={action}
      onClick={() => {
        flight.current?.abort();
        if (!inCart) {
          flight.current = new AbortController();
          onAdd(sticker.current, flight.current.signal);
        }
        void update(h => setGroceryInCart(h, day, item.name, !inCart));
      }}>
      <Image ref={sticker} src={stickerPath(item.name)} alt="" width={36} height={36} unoptimized />
      <span className="market-grocery-label"><strong>{item.name}</strong>
        <small id={packId}>{item.quantity} <span aria-hidden="true">·</span> {item.cents === null ? "Price needed" : pesos(item.cents)}</small>
      </span>
      <IngredientCartIcon added={inCart} />
    </button>
  </li>;
}

export function MarketCatalog({ dishes, day, browse = true, onAdd, notice }: {
  dishes: DishList[]; day: string; browse?: boolean; onAdd: OnAdd; notice?: ReactNode;
}) {
  const { home, ingredientCatalog, market } = useKitchen();
  const [query, setQuery] = useState("");
  const [aisle, setAisle] = useState<(typeof aisles)[number]>("All");
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [shownCount, setShownCount] = useState(phoneBatch);
  const namesInRecipes = new Set(dishes.flatMap(({ trip }) => trip.basket.rows.map(row => row.name)));
  const individual = new Set(home.groceryCart[day] ?? []);
  const groceries = useMemo(() => browse ? Array.from(ingredientCatalog.values())
    .sort((a, b) => (everydayOrder.get(a.name) ?? everydayOrder.size) - (everydayOrder.get(b.name) ?? everydayOrder.size) || a.name.localeCompare(b.name, "fil"))
    .map(need => ({ need, item: groceryItem(need, home, market?.prices ?? {}, market?.date ?? "") })) : [],
  [browse, ingredientCatalog, home, market]);
  function matches(need: Need) {
    const group = pantryGroup(need);
    return (aisle === "All" || aisle === group || (aisle === "Grocery" && group === "Custom")) &&
      (matchesIngredient(need, query) || englishPantryName(need.name).toLowerCase().includes(query.trim().toLowerCase()));
  }
  const visibleDishes = dishes.map(dish => ({
    ...dish, rows: dish.items.filter(({ row }) => matches(row)),
    pantry: dish.trip.basket.rows.filter(row => row.owned > 0 && matches(row)),
  })).filter(dish => dish.rows.length || dish.pantry.length);
  const visibleGroceries = groceries.filter(({ need }) =>
    (!namesInRecipes.has(need.name) || individual.has(need.name)) && matches(need));
  const noResults = !visibleGroceries.length && !visibleDishes.length;
  const nextCount = Math.min(phoneBatch, visibleGroceries.length - shownCount);

  return <section className="market-card market-catalog editor-surface" aria-labelledby="shopping-ingredients">
    <div className="market-catalog-tools">
      <div className="market-catalog-heading">
        <h2 id="shopping-ingredients" tabIndex={-1}>Ingredients</h2>
        <label className="market-search">
          <Search size={16} aria-hidden="true" />
          <input ref={search} type="search" aria-label="Search ingredients" placeholder="Search" value={query}
            enterKeyHint="done" onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
            onChange={e => { setQuery(e.target.value); setShownCount(phoneBatch); }} />
        </label>
      </div>
      {browse && <div className="market-aisles" role="group" aria-label="Ingredient categories">
        {aisles.map(label =>
          <button key={label} type="button" aria-pressed={aisle === label}
            onClick={() => { setAisle(label); setShownCount(phoneBatch); }}>{label}</button>)}
      </div>}
    </div>
    {notice}
    <div className="market-items" tabIndex={0} role="region" aria-label="Ingredient list">
      {visibleDishes.map(({ key, trip, rows, pantry }, index) => <section key={key} className="market-priority">
        <h3>For {trip.basket.name}</h3>
        <ul>{rows.map(item => <MarketItem key={item.row.name} item={item} trip={trip} tripKey={key} onAdd={onAdd}
          anchorSuffix={index ? "-" + trip.basket.recipeId : ""} />)}</ul>
        {!!pantry.length && <details className="market-pantry"><summary>Already at home ({pantry.length}) <ChevronDown size={14} /></summary>
          <ul>{pantry.map(row => <li key={row.name}>{row.name} · {showQty(row.owned, row.unit, "en")}</li>)}</ul>
        </details>}
      </section>)}
      {!!visibleGroceries.length && <section className="market-general">
        {dishes.length > 0 && <h3>More groceries</h3>}
        <ul ref={list} id="market-grocery-options" className="market-grocery-grid" aria-label="Individual groceries">
          {visibleGroceries.map(({ item }, index) => <GroceryButton key={item.name} item={item} inCart={individual.has(item.name)}
            beyondPage={index >= shownCount} day={day} onAdd={onAdd} />)}
        </ul>
        {nextCount > 0 && <button type="button" className="market-more-groceries" aria-controls="market-grocery-options"
          onClick={() => {
            const firstNew = list.current?.children[shownCount]?.querySelector("button");
            setShownCount(shownCount + nextCount);
            requestAnimationFrame(() => firstNew?.focus({ preventScroll: true }));
          }}>Show {nextCount} more {nextCount === 1 ? "ingredient" : "ingredients"} <ChevronDown size={16} aria-hidden="true" /></button>}
      </section>}
      {noResults && <div className="market-no-results"><strong>No matching ingredients</strong>
        {(query || aisle !== "All") && <button type="button" onClick={() => {
          setQuery(""); setAisle("All"); setShownCount(phoneBatch); search.current?.focus();
        }}>Clear filters</button>}
      </div>}
    </div>
  </section>;
}
