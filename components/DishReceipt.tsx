"use client";
import { useRouter } from "next/navigation";
import { ArrowRight, CookingPot, ShoppingBasket } from "lucide-react";
import { useKitchen } from "./Kitchen";
import { englishOfferSource } from "@/lib/pantry-stickers";
import { DateLabel } from "./KitchenShell";
import { pesos, purchaseAmount, showQty, type Offer, type Basket, type BasketRow, type Purchase } from "@/lib/basket";
import { isShopSukiOffer } from "@/lib/shopsuki";
import { beginTrip, recentIds, tripKey } from "@/lib/household";
import { addRecipeToCart } from "@/lib/shopping-list";

function receiptSource(offer: Offer, language: "en" | "fil") {
  const shopSuki = isShopSukiOffer(offer);
  const name = shopSuki ? "ShopSuki" : language === "en" ? englishOfferSource(offer) : offer.source;
  const source = offer.url ? <a className="inline-link" href={offer.url}>{name}</a> : name;
  return { source, recorded: shopSuki ? "" : offer.date };
}

export function PurchaseSourceNote({ offer, today }: { offer: Offer; today?: string }) {
  const { source, recorded } = receiptSource(offer, "fil");
  return <>{source}{recorded && <>
    {" · "}<DateLabel day={recorded} />
    {today && recorded < today && (Date.parse(today) - Date.parse(recorded) > 30 * 86400000
      ? " · higit 30 araw na" : " · nakaraang tala")}
  </>}</>;
}

const packLabels: Record<string, string> = {
  "1 sibuyas": "1 onion", "3 kalamansi": "3 calamansi", "1 puso": "1 banana blossom",
  "2 sili": "2 chilies", "1 tangkay": "1 stalk", "5 tangkay": "5 stalks",
};

function purchaseDisplay({ offer, count }: Purchase, unit: string, today: string) {
  const label = offer.label ?? "";
  const pack = packLabels[label] ?? showQty(offer.size, unit, "en");
  const product = label && !offer.perKg && !packLabels[label] && label !== "Bawat piraso" &&
    label !== showQty(offer.size, unit) && label !== pack ? label.replace(/\bpiraso\b/g, "pieces") : "";
  const { source, recorded } = receiptSource(offer, "en");
  const oldQuote = recorded && Date.parse(today) - Date.parse(recorded) > 30 * 86400000;
  const date = recorded && <>
    <DateLabel day={recorded} locale="en-PH" />
    {oldQuote && <> <span className="quote-age">(over 30 days old)</span></>}
  </>;
  const packs = count > 1 ? `${count} × ${pack}` : pack;
  const amount = offer.perKg
    ? <>about <strong>{showQty(count * offer.size, unit, "en")}</strong> at <strong>{pesos(Math.round(offer.perKg * 100))}/kg</strong></>
    : <><strong>{packs}</strong> {count > 1 ? "at" : "for"} <strong>{pesos(Math.round(offer.price * 100))}</strong>{count > 1 && " each"}</>;
  return { packs, amount, product, source, date };
}

export function IngredientPurchaseFacts({ row, today }: { row: BasketRow; today: string }) {
  const mixed = row.purchases.length > 1;
  return row.purchases.map((purchase, index) => {
    const { packs, amount, product, source, date } = purchaseDisplay(purchase, row.unit, today);
    const showPacks = !mixed && !purchase.offer.perKg && (purchase.count > 1 || Boolean(packLabels[purchase.offer.label ?? ""]));
    return (
      <dl className="ingredient-facts ingredient-offer" key={index}>
        {product && <div><dt>Product</dt><dd>{product}</dd></div>}
        {mixed && <div><dt>Purchase</dt><dd>{amount}</dd></div>}
        {showPacks && <div><dt>{purchase.count > 1 ? "Packs to buy" : "Pack size"}</dt><dd>{packs}</dd></div>}
        <div><dt>Price source</dt><dd>{source}</dd></div>
        {date && <div><dt>Recorded on</dt><dd>{date}</dd></div>}
      </dl>
    );
  });
}

function RecipePurchase({ purchase, unit, today }: { purchase: Purchase; unit: string; today: string }) {
  const { amount, product, source, date } = purchaseDisplay(purchase, unit, today);
  return (
    <div className="ingredient-purchase">
      <p className="purchase-amount">Buy {amount}</p>
      {product && <p className="purchase-product">{product}</p>}
      <p className="ingredient-source">{source}{date && <> · {date}</>}</p>
    </div>
  );
}

export function PurchaseDetail({ row, language = "fil" }: { row: BasketRow; language?: "fil" | "en" }) {
  const { today } = useKitchen();
  if (!row.purchases.length) return null;
  if (language === "en") {
    return row.purchases.map((purchase, index) => (
      <RecipePurchase key={index} purchase={purchase} unit={row.unit} today={today} />
    ));
  }
  return (
    <>
      {row.purchases.map(({ offer, count }, index) => (
        <span className="purchase-note" key={index}>
          {purchaseAmount({ offer, count }, row.unit)} ·{" "}
          {offer.perKg
            ? pesos(Math.round(offer.perKg * 100)) + "/kg"
            : pesos(Math.round(offer.price * 100)) + " bawat kuha"}
          {offer.label && <> · {offer.label}</>} ·{" "}
          <PurchaseSourceNote offer={offer} today={today} />
        </span>
      ))}
    </>
  );
}
export function StartList({ basket, showArrow = true }: { basket: Basket; showArrow?: boolean }) {
  const router = useRouter(),
    { today, market, update, home } = useKitchen();
  const prior = home.trips[tripKey(today, basket.recipeId)];
  const hasReceipt = prior && (prior.cooked || Object.keys(prior.paid).length > 0);
  const resume = hasReceipt && JSON.stringify(prior.basket.rows) !== JSON.stringify(basket.rows);
  const blocked = !!today && recentIds(home, today).has(basket.recipeId);
  return (
    <button
      className="primary"
      disabled={basket.cents === null && !hasReceipt}
      onClick={async () => {
        const review = hasReceipt || basket.cents === 0;
        const key = tripKey(today, basket.recipeId);
        await update(h => {
          if (review) return beginTrip(h, today, basket, market?.date ?? "");
          const next = addRecipeToCart(h, today, basket, market?.date ?? "");
          return next.trips[key] && next.active !== key ? { ...next, active: key } : next;
        });
        if (review) {
          const cooking = (hasReceipt ? prior.basket.cents : basket.cents) === 0;
          router.push("/listahan?receipt=" + encodeURIComponent(key) + (cooking ? "#luto" : ""));
        } else {
          router.push("/listahan");
        }
      }}
    >
      {basket.cents === 0 ? <CookingPot size={17} /> : <ShoppingBasket size={17} />}
      {resume
        ? "Resume shopping list"
        : blocked
          ? "Choose this dish anyway"
          : basket.cents === 0
            ? "Start cooking"
            : "Open shopping list"}
      {showArrow && <ArrowRight size={15} />}
    </button>
  );
}
