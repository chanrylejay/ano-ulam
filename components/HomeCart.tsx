"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ShoppingCart } from "lucide-react";
import { MarketCart } from "@/app/listahan/MarketCart";
import { animateRecipeCartAdd } from "@/app/listahan/cart-motion";
import type { Basket } from "@/lib/basket";
import { tripKey } from "@/lib/household";
import { stickerPath } from "@/lib/pantry-stickers";
import { addRecipeToCart, groceryCartGroup, recipeCartState, shoppingDishes } from "@/lib/shopping-list";
import { StartList } from "./DishReceipt";
import { useKitchen } from "./Kitchen";

type CartRef = RefObject<HTMLButtonElement>;

function openCart(trigger: HTMLButtonElement) {
  const dialog = document.getElementById("market-cart");
  if (dialog instanceof HTMLDialogElement && !dialog.open) {
    trigger.focus({ preventScroll: true });
    dialog.showModal();
  }
}

export function AddRecipeToCart({ basket, cartRef }: { basket: Basket; cartRef?: CartRef }) {
  const { home, today, market, update } = useKitchen();
  const trip = home.trips[tripKey(today, basket.recipeId)];
  const { rows, missing, changed, priced } = recipeCartState(basket, trip);
  const inCart = rows.length > 0 && !missing.length && !changed;
  const busy = useRef(false);
  const motion = useRef<AbortController | null>(null);
  useEffect(() => () => motion.current?.abort(), []);

  if (!rows.length && !changed && priced) {
    return cartRef ? <StartList basket={basket} showArrow={false} />
      : <span className="cookbook-cart-note" lang="en">Nothing to buy</span>;
  }
  const opensCart = !!cartRef && inCart;
  return (
    <>
      <button type="button" className="primary recipe-cart-add" lang="en"
        disabled={!priced} data-added={inCart || undefined}
        aria-disabled={!cartRef && inCart || undefined}
        aria-haspopup={opensCart ? "dialog" : undefined} aria-controls={opensCart ? "market-cart" : undefined}
        title={opensCart ? "View shopping cart" : undefined}
        onClick={async event => {
          if (inCart) {
            if (opensCart) openCart(event.currentTarget);
            return;
          }
          if (busy.current) return;
          const button = event.currentTarget;
          const key = tripKey(today, basket.recipeId);
          busy.current = true;
          motion.current?.abort();
          const controller = cartRef?.current ? new AbortController() : null;
          motion.current = controller;
          let added: string[] = [];
          try {
            await update(latest => {
              const next = addRecipeToCart(latest, today, basket, market?.date ?? "");
              if (controller && next !== latest) {
                const before = latest.trips[key]?.inBag ?? [];
                added = (next.trips[key]?.inBag ?? []).filter(name => !before.includes(name));
              }
              return next;
            });
            if (controller && added.length && cartRef?.current) {
              animateRecipeCartAdd(button, Array.from(new Set(added.map(stickerPath))), cartRef.current, controller.signal);
            }
          } finally { busy.current = false; }
        }}>
        {inCart ? <Check size={18} aria-hidden="true" /> : <ShoppingCart size={18} aria-hidden="true" />}
        {inCart ? "Added to cart" : changed && !missing.length ? "Update cart" : "Add to cart"}
      </button>
      {!cartRef && rows.length > missing.length && (
        <button type="button" className="cookbook-show-cart" lang="en" aria-haspopup="dialog" aria-controls="market-cart"
          onClick={event => openCart(event.currentTarget)}>
          Show your cart <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}
    </>
  );
}

export function RecipeCart({ cartRef }: { cartRef?: CartRef }) {
  const { home, today, update, market } = useKitchen();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const groups = useMemo(() => [
    ...shoppingDishes(home, today).map(dish => dish.cart),
    groceryCartGroup(home, today, market?.prices ?? {}, market?.date ?? ""),
  ], [home, today, market]);
  const count = groups.reduce((total, group) => total + group.items.length, 0);

  async function openList(key?: string) {
    if (key) await update(h => h.trips[key] && h.active !== key ? { ...h, active: key } : h);
    router.push("/listahan");
  }

  return (
    <>
      {cartRef && <button ref={cartRef} type="button" className="home-cart-trigger" lang="en"
        title="Shopping cart" aria-label={`Open shopping cart, ${count} ${count === 1 ? "item" : "items"}`}
        aria-haspopup="dialog" aria-controls="market-cart"
        onClick={event => openCart(event.currentTarget)}>
        <span data-cart-slot><ShoppingCart size={28} data-cart-glyph aria-hidden="true" /></span>
        <b data-cart-count data-filled={count > 0 || undefined} aria-hidden="true">{count}</b>
      </button>}
      <span className="sr-only" role="status" lang="en">{count} {count === 1 ? "ingredient" : "ingredients"} in your cart</span>
      <MarketCart dialogRef={dialog} groups={groups}
        onOpenList={() => {
          const dishes = groups.filter(group => !group.groceryDay);
          void openList((dishes.find(group => group.key === home.active) ?? dishes[0])?.key);
        }} />
    </>
  );
}
