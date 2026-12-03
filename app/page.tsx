"use client";

import "./home-mast.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ArrowRight, ChevronDown, Soup, Users, Wallet } from "lucide-react";
import { HomeHeader } from "@/components/HomeHeader";
import { AddRecipeToCart, RecipeCart } from "@/components/HomeCart";
import { TodaySavings } from "@/components/MealChoices";
import { MealCard } from "@/components/MealCard";
import type { CheckIngredient } from "@/components/RecipeIngredientRow";
import { useKitchen } from "@/components/Kitchen";
import { Frame, DateLabel, MarketStatus, ProteinTabs, ServingSelect } from "@/components/KitchenShell";
import { pricedStaples } from "@/lib/market-summary";
import { pesos, type Basket } from "@/lib/basket";
import { cheapestOnMenu, dishReason } from "@/lib/dish-reason";
import { previousDates, recordPick, rotationReturns, setChecklistStock, tripKey } from "@/lib/household";
import { matchesProteinFilter, PROTEIN_TABS, type ProteinFilter } from "@/lib/protein-tabs";
import { stickerPath } from "@/lib/pantry-stickers";
import { RECIPES } from "@/lib/recipes";
import { jsonLd, siteName, siteUrl } from "@/lib/site-metadata";

const recipes = new Map(RECIPES.map((r) => [r.id, r]));

function HouseholdTools() {
  const { home, band, update } = useKitchen();
  const [budget, setBudget] = useState(""),
    [rice, setRice] = useState("");
  return (
    <div className="household-tools">
      <details className="portion">
        <summary>
          <Users size={15} aria-hidden="true" /> {band.people} people
          <ChevronDown size={13} aria-hidden="true" />
        </summary>
        <ServingSelect />
      </details>
      <details className="budget" id="badyet-ngayon">
        <summary>
          <Wallet size={16} />
          {home.cap === null ? "Budget" : pesos(home.cap) + " budget"}
          <ChevronDown size={13} />
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cap = budget === "" ? null : Math.round(Number(budget) * 100);
            update((h) => ({ ...h, cap }));
            e.currentTarget.closest("details")?.removeAttribute("open");
          }}
        >
          <label htmlFor="cap">Spending limit (₱)</label>
          <input
            id="cap"
            type="number"
            min="0"
            step="0.01"
            placeholder={home.cap === null ? "No limit" : String(home.cap / 100)}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
          <button className="secondary">Save</button>
          {home.cap !== null && (
            <button
              type="button"
              className="inline-link"
              onClick={() => {
                setBudget("");
                update((h) => ({ ...h, cap: null }));
              }}
            >
              Remove limit
            </button>
          )}
        </form>
      </details>
      <details className="budget rice">
        <summary>
          <Soup size={15} />
          {home.riceGrams ? "With rice" : "Dish only"}
          <ChevronDown size={13} />
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update((h) => ({ ...h, riceGrams: Number(rice) || 0 }));
            e.currentTarget.closest("details")?.removeAttribute("open");
          }}
        >
          <label htmlFor="rice-g">Rice (g) for 1–3 people</label>
          <input
            id="rice-g"
            type="number"
            min="0"
            max="10000"
            step="1"
            placeholder={String(home.riceGrams)}
            value={rice}
            onChange={(e) => setRice(e.target.value)}
          />
          <button className="secondary">Save</button>
          {home.riceGrams > 0 && (
            <button
              type="button"
              className="inline-link"
              onClick={() => {
                setRice("");
                update((h) => ({ ...h, riceGrams: 0 }));
              }}
            >
              Remove rice
            </button>
          )}
        </form>
      </details>
    </div>
  );
}

function WeekHistory({ priced }: { priced: number }) {
  const { today, home } = useKitchen();
  const recent = today ? [today, ...previousDates(today, 6)].filter((d) => home.days[d]) : [];
  const returns = today ? rotationReturns(home, today) : new Map<string, string>();
  return (
    <details className="daily-context" id="kasaysayan-ng-ulam">
      <summary>This week’s meals</summary>
      <p>
        Dishes featured or cooked in the last six days are skipped today. {priced} of {RECIPES.length} dishes have complete prices.
      </p>
      {recent.map((day) => (
        <div key={day} className="history-day">
          <DateLabel day={day} />
          <span>
            {Array.from(new Set([...home.days[day].featured, ...home.days[day].cooked])).map((id) => (
              <span key={id} className="history-entry">
                {home.days[day].cooked.includes(id) ? "Cooked" : "Suggested"} · {recipes.get(id)?.name}
                {returns.has(id) && (
                  <small>
                    {" "}
                    · Available again <DateLabel day={returns.get(id)!} short />
                  </small>
                )}
              </span>
            ))}
          </span>
        </div>
      ))}
      <Link className="inline-link" href="/linggo">
        Plan the week →
      </Link>
    </details>
  );
}

function MenuSuggestion({ basket, pick, first, cheapest, label, onCheck, cartRef }: {
  basket: Basket;
  pick: Basket;
  first: boolean;
  cheapest: boolean;
  label?: string;
  onCheck: CheckIngredient;
  cartRef: RefObject<HTMLButtonElement>;
}) {
  const { home, market, comparison: previous, today } = useKitchen();
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const card = (first || expanded) && (
    <MealCard
      basket={basket}
      featured
      anchorId={first ? "sangkap-at-gastos" : undefined}
      label={label}
      onCheck={onCheck}
      shoppingAction={<AddRecipeToCart basket={basket} cartRef={cartRef} />}
      reason={dishReason(basket, home, today, market, previous, cheapest)}
    />
  );
  if (first) return card;
  const ingredients = basket.personal || basket.swapId ? basket.rows :
    recipes.get(basket.recipeId)?.ingredients.filter(item => !item.optional && !item.isPantry) ?? basket.rows;
  const stickers = Array.from(new Set(ingredients.slice(0, 2).map(item => stickerPath(item.name))));
  const difference = basket.cents !== null && pick.cents !== null ? basket.cents - pick.cents : null;
  const comparison =
    home.cap !== null && basket.cents !== null && basket.cents > home.cap ? "Lampas sa badyet" :
    difference === null ? undefined : difference === 0 ? "Kapresyo" :
    pesos(Math.abs(difference)) + (difference > 0 ? " dagdag" : " mas mura");
  return (
    <div className="alternative" data-open={expanded || undefined}>
      <button
        type="button"
        className="alternative-trigger"
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-label={expanded ? `Isara ang recipe ng ${basket.name}` : undefined}
        onClick={() => setExpanded(!expanded)}
      >
        {!expanded && <>
          {stickers.length > 0 && <span className="dish-menu-stickers" aria-hidden="true">
            {stickers.map(src => <Image key={src} src={src} width={52} height={52} alt="" loading="lazy" unoptimized />)}
          </span>}
          <span className="alt-name">{basket.name}</span>
          <span className="alt-price">
            {basket.cents === null ? "Price unavailable" : pesos(basket.cents)}
            {comparison && <small>{comparison}</small>}
          </span>
        </>}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div id={panelId} hidden={!expanded}>{card}</div>
    </div>
  );
}

export default function Home() {
  const { home, update, today, ready, market, priceChecked, daily, baskets } = useKitchen();
  const [filter, setFilter] = useState<ProteinFilter>("lahat");
  const allTab = useRef<HTMLButtonElement>(null);
  const cartButton = useRef<HTMLButtonElement>(null);
  const budgetRequested = ready && new URLSearchParams(window.location.search).get("badyet") === "1";
  useEffect(() => {
    if (budgetRequested) reveal("badyet-ngayon");
  }, [budgetRequested]);
  const pick = ready ? daily?.pick : undefined;
  const id = pick?.recipeId;
  const cooked = home.days[today]?.cooked || [];
  const finished = cooked.length > 0;
  const already = !!id && !!home.days[today]?.featured.includes(id);
  useEffect(() => {
    if (priceChecked && id && !already && !finished) update((h) => recordPick(h, today, id));
  }, [priceChecked, id, already, today, finished, update]);
  const featuredId = finished ? cooked[cooked.length - 1] : id;
  const pickedRecipe = featuredId ? recipes.get(featuredId) : undefined;
  const featuredBasket = finished && featuredId
    ? home.trips[tripKey(today, featuredId)]?.basket ?? baskets.find((basket) => basket.recipeId === featuredId)
    : pick;
  const menu = daily?.menu ?? [];
  const cheapestId = cheapestOnMenu(menu);
  const visible =
    ready && pick && !finished
      ? menu.filter((b) => matchesProteinFilter(recipes.get(b.recipeId)!, filter))
      : [];
  const priced = baskets.filter((b) => b.cents !== null).length;
  const showsPick = visible.some((b) => b.recipeId === id);
  const cheapest = daily?.ranked[0];
  const stop = daily?.stop;
  function reveal(id: string) {
    const details = document.getElementById(id) as HTMLDetailsElement | null;
    if (!details) return;
    details.open = true;
    (details.querySelector<HTMLElement>("input") || details.querySelector("summary"))?.focus();
  }
  const chosen = !!id && home.days[today]?.selection?.id === id;
  const cheapestToday = pick?.cents != null && pick.cents === daily?.eligible[0]?.cents;
  const selectedTab = PROTEIN_TABS.find((t) => t.key === filter)!;
  const checkIngredient: CheckIngredient = (row, checked) => {
    void update((household) => setChecklistStock(household, row, today, checked));
  };

  return (
    <Frame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "WebSite", name: siteName,
        alternateName: "Ano Ulam?", url: siteUrl + "/", inLanguage: "fil",
      }) }} />
      <HomeHeader
        day={today}
        pantryCount={Object.keys(home.stock).length}
        recipeId={featuredId}
        dishName={pickedRecipe?.name || ""}
        basket={featuredBasket}
        ready={ready}
        receiptHref={featuredId && (finished || !showsPick)
          ? "/ulam?ulam=" + encodeURIComponent(featuredId) : "#sangkap-at-gastos"}
        priceTags={pricedStaples(market?.prices || {})}
      />
      <main id="main-content" tabIndex={-1} className="k-wrap py-5">
        <p className="sr-only" role="status">
          {pick && !finished
            ? filter === "lahat"
              ? "Ulam ngayon: " + pick.name + (pick.cents === null ? "." : ", " + pesos(pick.cents) + " ang bibilhin.")
              : `${selectedTab.label}: ${visible.length} ulam ngayon.`
            : ""}
        </p>
        <div className="home-menu-tools">
          {ready && !finished && <ProteinTabs value={filter} onChange={setFilter} allButtonRef={allTab} />}
          <RecipeCart cartRef={cartButton} />
        </div>
        {visible.length > 0 && filter === "lahat" && <TodaySavings dishes={visible} />}
        {!ready ? (
          <div className="sheet empty-block" role="status">
            <p>Kinukuha ang mga presyo…</p>
          </div>
        ) : finished ? (
          <section className="sheet">
            <h2>Niluto mo ngayong araw · {pickedRecipe?.name}</h2>
            <p>Naitala na ang niluto mo. Bukas ulit ang susunod na rekomendasyon.</p>
            <Link href={featuredId ? "/listahan?receipt=" + encodeURIComponent(tripKey(today, featuredId)) : "/listahan"} className="text-link">
              Tingnan ang listahan →
            </Link>
            <WeekHistory priced={priced} />
          </section>
        ) : visible.length && pick ? (
          <>
            {budgetRequested && <HouseholdTools />}
            <ul key={filter} id="mga-ulam" className="mt-3 space-y-3 sm:mt-5" aria-label="Mga ulam ngayon">
              {visible.map((b, i) => (
                <li key={b.recipeId} id={i === 1 ? "ibang-ulam" : undefined}>
                  <MenuSuggestion
                    basket={b}
                    pick={pick}
                    first={i === 0}
                    cheapest={b.recipeId === cheapestId}
                    label={b.recipeId !== id ? undefined :
                      chosen ? "Pinili mo ngayon" : cheapestToday ? "Pinakasulit ngayong araw" : "Ulam ngayong araw"}
                    onCheck={checkIngredient}
                    cartRef={cartButton}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : pick && selectedTab.ingredient ? (
          <article className="category-empty" lang="fil" aria-labelledby="category-empty-title">
            <Image className="category-illustration" src={stickerPath(selectedTab.ingredient)} alt="" width={144} height={144} unoptimized />
            <h2 id="category-empty-title">Wala munang {selectedTab.label.toLocaleLowerCase("fil")} sa menu.</h2>
            <button type="button" className="primary category-return" onClick={() => {
              setFilter("lahat");
              allTab.current?.focus({ preventScroll: true });
            }}>
              Tingnan ang {menu.length > 1 ? menu.length + " " : ""}ulam ngayon
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </article>
        ) : (
          <section className="sheet empty-block" id="sangkap-at-gastos" tabIndex={-1}>
            <h2>Walang pasok na ulam ngayon.</h2>
            <p className="empty-hero">
              {cheapest && stop?.kind === "budget" ? (
                "Pinakamababa ang " +
                cheapest.name +
                " sa " +
                pesos(cheapest.cents!) +
                ". Kulang ng " +
                pesos(stop.short) +
                " sa badyet."
              ) : stop?.kind === "rotation" ? (
                <>
                  Naitampok o naluto na nitong linggo ang lahat ng puwedeng ulam na may kumpletong presyo. May
                  babalik <DateLabel day={stop.available} short />.
                </>
              ) : stop?.kind === "price" ? (
                "Wala pang kumpletong tantiya. Kulang ang presyo ng " +
                stop.ingredient.toLocaleLowerCase() +
                "."
              ) : (
                "Walang pasok sa kasalukuyang pantry, presyo at iniiwasang sangkap."
              )}
            </p>
            <div className="button-row">
              {stop?.kind === "budget" ? (
                <button className="inline-link" onClick={() => reveal("badyet-ngayon")}>
                  Baguhin ang badyet
                </button>
              ) : stop?.kind === "rotation" ? (
                <button className="inline-link" onClick={() => reveal("kasaysayan-ng-ulam")}>
                  Kailan puwedeng ulitin?
                </button>
              ) : stop?.kind === "price" ? (
                <Link
                  className="inline-link"
                  href={"/pantry?item=" + encodeURIComponent(stop.ingredient) + "&presyo=1"}
                >
                  Ilagay ang presyo sa suki
                </Link>
              ) : (
                <Link className="inline-link" href="/pantry">
                  Ayusin ang pantry at mga pagpipilian
                </Link>
              )}
            </div>
            <WeekHistory priced={priced} />
          </section>
        )}
        {ready && !visible.length && (!pick || budgetRequested) && <HouseholdTools />}
        {visible.length > 0 && filter !== "lahat" && <TodaySavings dishes={visible} />}
        {ready && !pick && <MarketStatus />}
      </main>
    </Frame>
  );
}
