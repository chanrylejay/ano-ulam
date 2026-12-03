"use client";

import Link from "next/link";
import { RegionSelect } from "@/components/MarketPreferences";
import { useKitchen } from "@/components/Kitchen";
import { ingredients } from "@/lib/basket";
import { manilaDay } from "@/lib/household";
import { regionalSource, regions } from "@/lib/regions";
import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUp, MapPin, Search, ShoppingCart } from "lucide-react";
import { KitchenPageHeader } from "@/components/KitchenPageHeader";
import { DateLabel } from "@/components/KitchenShell";
import { stickerPath } from "@/lib/pantry-stickers";
import "./prices.css";
import { Footer } from "@/components/Footer";

type PriceWithCommodity = {
  id: string;
  price_prevailing: number;
  commodities: { name: string; category: string; original_name?: string };
  recipeIngredients?: string[];
  unit?: string;
};
const regionalCategory: Record<string,string> = {
  Karne: "pork",
  Isda: "fish",
  "Gulay at rekado": "lowland-vegetables",
};
function regionalRows(prices: Record<string, number>): PriceWithCommodity[] {
  return Object.entries(prices).map(([key, price]) => {
    const matches = Array.from(ingredients.values()).filter((need) =>
      need.daKey === key || (need.name === "Mantika" && key === "Cooking Oil (Palm) 1 L")
    );
    const first = matches[0];
    const category = first?.name === "Itlog" ? "eggs" : regionalCategory[first?.section] || "others";
    const unit = first?.name === "Mantika" ? " / 1 L" : first?.unit === "pc" ? "/pc" : "/kg";
    return {
      id: key,
      price_prevailing: price,
      commodities: { name: first?.name || key, category },
      recipeIngredients: matches.map((need) => need.name),
      unit,
    };
  });
}

const tabCategories = [
  { value: "all", label: "All" },
  { value: "meats", label: "Meat, fish & eggs" },
  { value: "vegetables", label: "Vegetables" },
  { value: "fruits", label: "Fruits" },
  { value: "spices", label: "Spices" },
  { value: "others", label: "Other" },
];

function getSimpleCategory(category: string): string {
  const meats = ["beef", "pork", "poultry", "fish", "eggs"];
  const vegetables = ["lowland-vegetables", "highland-vegetables"];
  const fruits = ["fruits"];
  const spices = ["spices"];
  if (meats.includes(category)) return "meats";
  if (vegetables.includes(category)) return "vegetables";
  if (fruits.includes(category)) return "fruits";
  if (spices.includes(category)) return "spices";
  return "others";
}

function getPriceUnit(category: string, name: string): string {
  if (category === "eggs") return "/pc";
  const lower = name.toLowerCase();
  if (lower.includes("cooking oil") || lower.includes("mantika")) return "/L";
  return "/kg";
}

function getEmojiForItem(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("itlog") || lower.includes("egg")) return "🥚";
  if (lower.includes("baboy") || lower.includes("pork") || lower.includes("liempo") || lower.includes("kasim") || lower.includes("pigue") || lower.includes("spare rib")) return "🐖";
  if (lower.includes("manok") || lower.includes("chicken") || lower.includes("whole chicken")) return "🐔";
  if (lower.includes("beef") || lower.includes("baka") || lower.includes("tadyang") || lower.includes("litid") || lower.includes("sirloin") || lower.includes("short rib")) return "🐄";
  if (lower.includes("bangus")) return "🐟";
  if (lower.includes("tilapia")) return "🐟";
  if (lower.includes("galunggong")) return "🐟";
  if (lower.includes("tamban")) return "🐟";
  if (lower.includes("tambakol") || lower.includes("tuna")) return "🐟";
  if (lower.includes("salmon")) return "🐟";
  if (lower.includes("pusit")) return "🦑";
  if (lower.includes("bigas") || lower.includes("rice") || lower.includes("malagkit")) return "🍚";
  if (lower.includes("mais") || lower.includes("corn")) return "🌽";
  if (lower.includes("sibuyas")) return "🧅";
  if (lower.includes("bawang")) return "🧄";
  if (lower.includes("luya") || lower.includes("ginger")) return "🫚";
  if (lower.includes("kamatis") || lower.includes("tomato")) return "🍅";
  if (lower.includes("talong") || lower.includes("eggplant")) return "🍆";
  if (lower.includes("sitaw")) return "🫘";
  if (lower.includes("ampalaya")) return "🥒";
  if (lower.includes("repolyo") || lower.includes("cabbage")) return "🥬";
  if (lower.includes("pechay")) return "🥬";
  if (lower.includes("kangkong")) return "🥬";
  if (lower.includes("malunggay")) return "🌿";
  if (lower.includes("saging") || lower.includes("banana")) return "🍌";
  if (lower.includes("mangga") || lower.includes("mango")) return "🥭";
  if (lower.includes("papaya")) return "🥝";
  if (lower.includes("sili") || lower.includes("chilli")) return "🌶️";
  if (lower.includes("sayote")) return "🥒";
  if (lower.includes("carrots")) return "🥕";
  if (lower.includes("patatas") || lower.includes("potato")) return "🥔";
  if (lower.includes("munggo") || lower.includes("mungbean")) return "🫘";
  if (lower.includes("asin") || lower.includes("salt")) return "🧂";
  if (lower.includes("gatas") || lower.includes("milk")) return "🥛";
  if (lower.includes("pakwan") || lower.includes("watermelon")) return "🍉";
  if (lower.includes("melon")) return "🍈";
  if (lower.includes("avocado")) return "🥑";
  if (lower.includes("suha") || lower.includes("pomelo")) return "🍊";
  /*
    The cart is the fallback AND the deliberate answer for anything whose emoji
    was misleading. Chan, 29 Jul 2026, went down the live list and called five
    of them wrong: the pouring jug for mantika, the jack-o-lantern for kalabasa,
    the wrapped sweet for asukal, the lemon for kalamansi and the green pepper
    for bell pepper red. His instruction was "please just make it a cart", so
    those five simply have no rule any more and fall through to here.

    A near-miss emoji is worse than none: a lemon next to kalamansi tells a
    Filipino shopper it is the wrong fruit.
  */
  return "🛒";
}

export default function PricesPage() {
  const { home, pantryReady } = useKitchen();
  const region = home.region;
  const [retry, setRetry] = useState(0);
  const [prices, setPrices] = useState<PriceWithCommodity[]>([]);

  const [selectedTab, setSelectedTab] = useState("all");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [searchQuery, setSearchQuery] = useState("");
  const [date, setDate] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    if (!pantryReady) return;
    const controller = new AbortController();
    setIsLoading(true);
    setPrices([]);
    setDate("");
    setError(null);
    async function fetchPrices() {
      try {
        const url = region === "ncr" ? "/api/prices" : "/api/prices?region=" + region;
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        setPrices(region === "ncr" ? data.prices : regionalRows(data.prices));
        setDate(data.date ? manilaDay(new Date(data.date)) : "");
      } catch {
        if (!controller.signal.aborted) setError("Walang makuhang tala para sa " + regions[region] + ".");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    fetchPrices();
    return () => controller.abort();
  }, [region, pantryReady, retry]);

  const filteredPrices = useMemo(() => {
    let filtered = [...prices];

    if (selectedTab !== "all") {
      filtered = filtered.filter((p) => {
        if (!p.commodities?.category) return false;
        return getSimpleCategory(p.commodities.category) === selectedTab;
      });
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((p) =>
        [p.commodities?.name, p.commodities?.original_name, ...(p.recipeIngredients || [])]
          .some(name => name?.toLowerCase().includes(query))
      );
    }

    filtered.sort((a, b) => {
      const priceA = a.price_prevailing || 0;
      const priceB = b.price_prevailing || 0;
      return sortOrder === "asc" ? priceA - priceB : priceB - priceA;
    });

    return filtered;
  }, [prices, selectedTab, sortOrder, searchQuery]);

  function resetFilters() {
    setSearchQuery("");
    setSelectedTab("all");
  }

  return (
    <div className="k-app min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      <KitchenPageHeader title={<>Presyo <em>Ngayon</em></>} variant="ingredients"
        detail={<><MapPin size={15} aria-hidden="true" /> {regions[region]}{date && <> · <DateLabel day={date} locale="en-PH" /></>}</>}
        art={<>
          <Image src={stickerPath("Pechay")} width={120} height={120} alt="" unoptimized />
          <Image src={stickerPath("Kamatis")} width={120} height={120} alt="" unoptimized />
        </>}
      />
      <main id="main-content" tabIndex={-1} className="k-wrap kitchen-paper market-board" lang="en">
        <div className="market-board-tools">
          <label className="market-lookup">
            <span>Find an ingredient</span>
            <span className="market-lookup-field"><Search size={17} aria-hidden="true" />
              <input type="search" placeholder="Search prices" value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)} />
            </span>
          </label>
          <RegionSelect english label="Market region" />
        </div>
        <div className="market-board-categories" role="group" aria-label="Market categories">
          {tabCategories.map(tab => (
            <button type="button" key={tab.value} aria-pressed={selectedTab === tab.value}
              onClick={() => setSelectedTab(tab.value)}>{tab.label}</button>
          ))}
        </div>
        <div className="market-board-caption">
          <h2><span role="status">{isLoading || error ? "Market prices" : filteredPrices.length + (filteredPrices.length === 1 ? " item" : " items")}</span></h2>
          <span className="paper-note">DA Bantay Presyo{region !== "ncr" && <> · <a className="paper-link" href={regionalSource}>AnoMura</a></>}</span>
        </div>
        {isLoading ? <p className="paper-panel paper-state" role="status">Loading prices…</p>
          : error ? <div className="paper-panel paper-state" role="status">
            <h3>Couldn’t load prices for {regions[region]}.</h3>
            <button className="paper-action" type="button" onClick={() => setRetry(v => v + 1)}>Try again</button>
          </div>
          : !prices.length ? <div className="paper-panel paper-state">
            <h3>No report for this region yet</h3><p className="paper-note">Choose another market region to see its prices.</p>
          </div>
          : !filteredPrices.length ? <div className="paper-panel paper-state">
            <h3>No matching items</h3><p className="paper-note">Try another ingredient or browse all market prices.</p>
            <button className="paper-action" onClick={resetFilters}>Clear filters</button>
          </div> : (
            <div className="paper-panel market-table-wrap">
              <table className="market-table">
                <caption className="sr-only">Market prices in {regions[region]}{date && " on " + date}</caption>
                <thead><tr>
                  <th scope="col">Market item</th>
                  <th scope="col" aria-sort={sortOrder === "asc" ? "ascending" : "descending"}>
                    <button type="button" title={sortOrder === "asc" ? "Lowest first" : "Highest first"}
                      aria-label={sortOrder === "asc" ? "Sort prices high to low" : "Sort prices low to high"}
                      onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}>
                      Price {sortOrder === "asc" ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                    </button>
                  </th>
                </tr></thead>
                <tbody>{filteredPrices.map(item => {
                  const { name, category } = item.commodities;
                  const unit = (item.unit || getPriceUnit(category, name)).trim();
                  const names = item.recipeIngredients || [];
                  const emoji = getEmojiForItem(name);
                  const sticker = emoji !== "🛒" && (names[0] || (category === "eggs" && "Itlog"));
                  return (
                    <tr key={item.id}>
                      <th scope="row"><div className="market-item">
                        <span className="market-item-art" aria-hidden="true">
                          {sticker ? <Image src={stickerPath(sticker)} width={28} height={28} alt="" loading="lazy" unoptimized />
                            : emoji === "🛒" ? <ShoppingCart size={16} /> : emoji}
                        </span>
                        <div>{name}
                          {names.length > 0 && <Link prefetch={false} className="market-recipes"
                            aria-label={"See recipes with " + names.join(" or ")}
                            href={"/ulam?" + new URLSearchParams(names.map(n => ["sangkap", n])).toString()}>
                            See recipes <ArrowRight size={12} aria-hidden="true" />
                          </Link>}
                        </div>
                      </div></th>
                      <td><strong>₱{item.price_prevailing.toFixed(2)}</strong><small>{unit}</small></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
      </main>
      <Footer english section="prices" />
    </div>
  );
}
