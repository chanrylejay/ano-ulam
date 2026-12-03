"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ChefHat, ChevronRight, Clipboard, Download, Plus, Printer, ShoppingCart, Soup, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useKitchen } from "@/components/Kitchen";
import { DateLabel, Frame } from "@/components/KitchenShell";
import { CookingSteps } from "@/components/CookingSteps";
import { cookingSteps, sides } from "@/lib/recipe-options";
import { regions } from "@/lib/regions";
import { bandByKey, SERVING_BANDS } from "@/lib/servings";
import {
  dailyChoice,
  beginTrip,
  canCook,
  finishCooking,
  dateAfter,
} from "@/lib/household";
import {
  costBasket,
  cookingAmount,
  pesos,
  purchaseAmount,
  roundQty,
  showQty,
} from "@/lib/basket";
import { RECIPES } from "@/lib/recipes";
import { dishPhoto } from "@/lib/dish-photos";
import { stickerPath } from "@/lib/pantry-stickers";
import { groceryCartGroup, shoppingDishes, shoppingItems } from "@/lib/shopping-list";
import { animateCartAdd } from "./cart-motion";
import { MarketCart } from "./MarketCart";
import { MarketCatalog } from "./MarketCatalog";
import { MarketDishPicker } from "./MarketDishPicker";
import "./market-list.css";
import "./market-browse.css";

export default function Shopping({ searchParams }: { searchParams: { receipt?: string } }) {
  const { home, update, today, ready, baskets, market } = useKitchen();
  const router = useRouter();
  const reviewKey = typeof searchParams.receipt === "string" && home.trips[searchParams.receipt] ? searchParams.receipt : null;
  const listDay = reviewKey ? home.trips[reviewKey].day : today;
  const dishes = useMemo(() => shoppingDishes(home, listDay), [home, listDay]);
  const focused = dishes.find(dish => dish.key === home.active) ?? dishes[0];
  const key = reviewKey ?? focused?.key;
  const trip = key ? home.trips[key] : undefined;
  const [copied, setCopied] = useState("");
  const cartButton = useRef<HTMLButtonElement>(null);
  const cartDialog = useRef<HTMLDialogElement>(null);
  const dishDialog = useRef<HTMLDialogElement>(null);
  const basket = trip?.basket;
  const recipe = RECIPES.find((r) => r.id === basket?.recipeId);
  const current =
    basket?.side && recipe
      ? costBasket(
          recipe,
          bandByKey(home.band).multiplier,
          home,
          market?.prices || {},
          market?.date || "",
          home.extras[recipe.id],
          today,
          basket.side,
        )
      : baskets.find((b) => b.recipeId === basket?.recipeId);
  const editableToday =
    trip &&
    !trip.cooked &&
    !Object.keys(trip.paid).length &&
    trip.day === today;
  const canRefresh =
    editableToday &&
    current &&
    current.cents !== null &&
    JSON.stringify(current.rows) !== JSON.stringify(basket?.rows);
  const catalogDishes = reviewKey && trip ? [{ key: reviewKey, trip, items: shoppingItems(trip) }]
    : focused ? [focused, ...dishes.filter(dish => dish.key !== focused.key)] : [];
  const shopping = catalogDishes[0]?.items ?? [];
  const cartGroups = [...dishes.map(dish => dish.cart), groceryCartGroup(home, listDay, market?.prices ?? {}, market?.date ?? "")];
  const cartCount = cartGroups.reduce((count, group) => count + group.items.length, 0);

  useEffect(() => {
    if (!ready) return;
    function openBookmark() {
      const hash = window.location.hash;
      if (hash !== "#luto" && !hash.startsWith("#market-ingredient-")) return;
      // Older links identified the receipt by the active trip rather than a query parameter.
      if (!reviewKey && home.active && key !== home.active) {
        router.replace("/listahan?receipt=" + encodeURIComponent(home.active) + hash, { scroll: false });
        return;
      }
      const details = document.getElementById(hash.slice(1));
      if (details instanceof HTMLDetailsElement) {
        details.open = true;
        details.querySelector("summary")?.focus({ preventScroll: true });
        details.scrollIntoView({ block: "nearest" });
      }
    }
    openBookmark();
    window.addEventListener("hashchange", openBookmark);
    return () => window.removeEventListener("hashchange", openBookmark);
  }, [ready, key, reviewKey, home.active, router]);

  async function switchDish(next: string, focusIngredients = false) {
    setCopied("");
    await update((h) => h.trips[next] ? { ...h, active: next } : h);
    if (focusIngredients) requestAnimationFrame(() => {
      const heading = document.getElementById("shopping-ingredients");
      heading?.focus({ preventScroll: true });
      const bannerBottom = cartButton.current?.closest("header")?.getBoundingClientRect().bottom ?? 0;
      if (heading && heading.getBoundingClientRect().top < bannerBottom) {
        heading.scrollIntoView({ block: "start" });
      }
    });
  }
  const remainingCash = shopping.some(({ left, next }) => left > 0 && !next)
    ? null
    : shopping.reduce((sum, { next }) => sum + (next?.cents ?? 0), 0);
  const hasPayments = !!trip && Object.keys(trip.paid).length > 0;
  const showPaid = hasPayments || trip?.cooked;
  const totalPaid = trip ? Object.values(trip.paid).reduce((a, b) => a + b, 0) : 0;
  const listText = basket
    ? [
        basket.name,
        ...shopping.map(({ row, bought, left, next }) => {
          const item = [row.name];
          if (bought) item.push("Nabili " + showQty(bought, row.unit) + " · " + pesos(trip!.paid[row.name]));
          if (left) {
            item.push("Kulang " + showQty(left, row.unit));
            item.push(
              next
                ? "Bili " +
                    next.purchases.map((p) => purchaseAmount(p, row.unit)).join(" + ") +
                    " · " +
                    pesos(next.cents)
                : "Kulang ang presyo",
            );
            if (trip?.inBag?.includes(row.name)) item.push("Nasa bayong");
          } else item.push(bought >= row.shortage ? "Bayad na" : "Mula sa pantry");
          const surplus = roundQty(bought + (next?.buy || 0) - row.shortage);
          if (surplus > 0) item.push("Tira " + showQty(surplus, row.unit));
          return item.join(" · ");
        }),
        "Unang tantiya · " + pesos(basket.cents!),
        "Aktuwal na binayaran · " + pesos(totalPaid),
        "Tantiya sa natitirang bibilhin · " +
          (remainingCash === null ? "Kulang ang presyo" : pesos(remainingCash)),
        ...(trip?.date
          ? [
              "Batayang tala ng DA · " +
                regions[basket.region || "ncr"] +
                (basket.region && basket.region !== "ncr" ? " (AnoMura)" : "") +
                " · " +
                trip.date,
            ]
          : []),
      ].join("\n")
    : "";
  function saveOffline() {
    if (!basket || !recipe) return;
    const content = [
      listText,
      "",
      "Gagamitin sa pagluluto",
      ...basket.rows.map((row) => row.name + " · " + cookingAmount(recipe, row, basket.multiplier)),
      "",
      basket.personal ? "Mga hakbang ng orihinal na recipe" : "Paano magluto",
      ...cookingSteps(recipe, basket).map((s, i) => i + 1 + ". " + s),
    ].join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = recipe.id + "-listahan.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const nextDay = today ? dateAfter(today, 1) : "";
  const remainingNames = trip?.cooked
    ? basket!.rows.filter((r) => (home.stock[r.name]?.qty || 0) > 0 && r.buy > 0).map((r) => r.name)
    : [];
  const nextMeals =
    trip?.cooked && remainingNames.length && nextDay
      ? dailyChoice(
          RECIPES.map((r) =>
            costBasket(
              r,
              bandByKey(home.band).multiplier,
              home,
              market?.prices || {},
              market?.date || "",
              home.extras[r.id],
              nextDay,
            ),
          ),
          home,
          nextDay,
        )
          .eligible.filter((b) => b.rows.some((r) => r.owned > 0 && remainingNames.includes(r.name)))
          .slice(0, 3)
      : [];
  const photo = basket && dishPhoto(basket.recipeId);
  const people = SERVING_BANDS.find((band) => band.multiplier === basket?.multiplier)?.people;
  return (
    <Frame>
      <header className="market-banner">
        <div className="market-rail market-mast">
          <Link href="/" className="market-home"><ArrowLeft size={16} aria-hidden="true" /> Home</Link>
          <h1>Listahan sa <em>palengke</em></h1>
          <div className="market-still-life" aria-hidden="true">
            {["Pechay", "Carrots", "Sibuyas"].map((name) => (
              <Image key={name} src={stickerPath(name)} alt="" width={112} height={112} unoptimized />
            ))}
          </div>
          <button ref={cartButton} type="button" className="market-cart-trigger"
            aria-haspopup="dialog" aria-controls="market-cart"
            aria-label={`Open shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              if (!cartDialog.current?.open) cartDialog.current?.showModal();
            }}>
            <ShoppingCart size={19} aria-hidden="true" /><span>Cart</span><b data-cart-count>{cartCount}</b>
          </button>
          <span className="sr-only" role="status">{cartCount} {cartCount === 1 ? "ingredient" : "ingredients"} in your cart</span>
        </div>
      </header>
      <main id="main-content" className="market-rail market-page" lang="en">
        {!ready ? (
          <p className="market-loading" role="status">Loading your list…</p>
        ) : (
          <>
            <div className="market-workbench">
              <MarketCatalog key={key ?? "groceries"} day={listDay} dishes={catalogDishes} browse={!reviewKey}
                onAdd={(source, signal) => animateCartAdd(source, cartButton.current, signal)}
                notice={<>
                {editableToday && current?.cents === null && market && (
                  <p className="market-refresh" role="status">
                    Showing your saved estimate. A current price is unavailable for {current.rows.filter((row) => row.cents === null).map((row) => row.name).join(", ")}.
                  </p>
                )}
                {canRefresh && current && (
                  <p className="market-refresh">
                    Your pantry or prices have changed.{" "}
                    <button type="button" onClick={() => update((h) => beginTrip(h, today, current, market?.date || ""))}>
                      Update list · {pesos(current.cents!)}
                    </button>
                  </p>
                )}
                </>} />
              <aside className="market-dishes" aria-labelledby="shopping-dishes">
                <div className="market-dishes-heading">
                  <h2 id="shopping-dishes">{reviewKey ? "Saved dish" : "Your dishes"}
                    {!trip && <small className="market-empty-caption">No dishes selected</small>}
                  </h2>
                  {reviewKey ? <Link href="/listahan">Back to today’s list</Link> :
                    <button type="button" className="market-choose" aria-haspopup="dialog" aria-controls="market-dish-selector"
                      onClick={() => dishDialog.current?.showModal()}><Plus size={15} aria-hidden="true" /> Add dishes</button>}
                </div>
                {trip && basket ? <>
                <div className="market-featured-dish">
                  <div className="market-dish-art" aria-hidden="true">
                    {photo ? <Image src={photo.src} width={230} height={230} alt="" unoptimized /> : <Soup size={58} />}
                  </div>
                  <div className="market-dish-caption">
                    <div className="market-dish-meta"><DateLabel day={trip.day} locale="en-PH" />
                      {people && <span><Users size={14} aria-hidden="true" /> {people} people</span>}
                    </div>
                    <h3 id="shopping-dish">{basket.name}</h3>
                    {basket.side && <p>With {sides[basket.side].name.toLocaleLowerCase()}</p>}
                    <div className="market-total">
                      <span>{showPaid ? (remainingCash === 0 ? "Total paid" : "Paid so far") : "Estimated total"}</span>
                      <strong>{pesos(showPaid ? totalPaid : basket.cents!)}</strong>
                    </div>
                    {hasPayments && remainingCash !== 0 && <p>{remainingCash === null ? "Remaining price unknown" : pesos(remainingCash) + " left (est.)"}</p>}
                    {showPaid && basket.cents !== totalPaid && <p>Original estimate · {pesos(basket.cents!)}</p>}
                  </div>
                </div>
                {!reviewKey && dishes.length > 1 && <ul className="market-dish-choices" aria-label="Switch dish">
                  {dishes.filter((dish) => dish.key !== key).map(({ key: otherKey, trip: other }) => {
                    const thumb = dishPhoto(other.basket.recipeId);
                    return <li key={otherKey}><button type="button" onClick={() => switchDish(otherKey, true)}>
                      {thumb && <Image src={thumb.src} alt="" width={42} height={42} unoptimized />}
                      <span>{other.basket.name}</span><ChevronRight size={16} aria-hidden="true" />
                    </button></li>;
                  })}
                </ul>}
                <div className="market-shortcuts">
                  <a href="#luto" onClick={() => {
                    const cooking = document.querySelector<HTMLDetailsElement>("#luto");
                    if (cooking) {
                      cooking.open = true;
                      cooking.querySelector("summary")?.focus({ preventScroll: true });
                    }
                  }}><ChefHat size={16} /> Cooking steps</a>
                  <button type="button" onClick={saveOffline}><Download size={16} /> Save offline</button>
                </div>
                </> : <div className="market-dishes-empty">
                  <div><h3>No dishes selected</h3>
                    <p>Choose a dish to see its ingredients first.</p></div>
                  <Image src="/recipe-editor/kaldero.webp" width={122} height={80} alt="" unoptimized />
                </div>}
              </aside>
            </div>
            {trip && key && recipe && basket && <>
            <div className="market-bottom" lang="fil">
              <CookingSteps key={key} recipe={recipe} basket={basket} forTrip>
                <div className="cook-confirm">
                  {trip.cooked ? (
                    <p className="bought">
                      <CheckCircle2 size={17} /> Naitala ang niluto.
                    </p>
                  ) : (
                    <button
                      className="primary"
                      disabled={!canCook(trip, home, today)}
                      onClick={() => update((h) => finishCooking(h, key, today))}
                    >
                      <Soup size={17} /> Naluto ko na
                    </button>
                  )}
                  {!trip.cooked && !canCook(trip, home, today) && (
                    <small>Kumpirmahin muna ang mga binili o i-update ang laman ng pantry.</small>
                  )}
                </div>
              </CookingSteps>
            </div>
            <aside className="market-extras">
              {!!nextMeals.length && (
                <div className="market-leftovers" lang="fil">
                  <h2>Ulam bukas gamit ang natira</h2>
                  {nextMeals.map((b) => (
                    <p className="choice-line" key={b.recipeId}>
                      <Link className="inline-link" href={"/ulam?ulam=" + b.recipeId + "#dish-" + b.recipeId}>
                        {b.name} · {pesos(b.cents!)}
                      </Link>
                      <small className="purchase-note">
                        Gagamitin ang{" "}
                        {b.rows
                          .filter((r) => r.owned > 0 && remainingNames.includes(r.name))
                          .map((r) => r.name)
                          .join(", ")}
                        .
                      </small>
                    </p>
                  ))}
                </div>
              )}
              <div className="market-footer-tools">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(listText);
                      setCopied("List copied.");
                    } catch {
                      setCopied(listText);
                    }
                  }}
                >
                  <Clipboard size={15} /> Copy list
                </button>
                <button type="button" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
                <Link href="/pantry">Open pantry</Link>
              </div>
              {copied && (
                <p role="status" className="copy-status">
                  {copied}
                </p>
              )}
            </aside>
            </>}
          </>
        )}
      </main>
      <MarketDishPicker dialogRef={dishDialog} selectedIds={new Set(dishes.map(dish => dish.trip.basket.recipeId))} />
      <MarketCart dialogRef={cartDialog} groups={cartGroups} checkoutDay={listDay} />
    </Frame>
  );
}
