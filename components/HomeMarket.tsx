"use client";

import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { useKitchen } from "./Kitchen";
import { DateLabel } from "./KitchenShell";
import { pesos } from "@/lib/basket";
import type { pricedStaples } from "@/lib/market-summary";
import { regions } from "@/lib/regions";

function priceTrend(delta: number) {
  if (delta === 0) return { direction: "steady", icon: ArrowRight, label: "Pareho ang presyo" };
  if (delta > 0) return { direction: "up", icon: ArrowUp, label: "Tumaas ng " + pesos(delta) };
  return { direction: "down", icon: ArrowDown, label: "Bumaba ng " + pesos(-delta) };
}

export function HomeMarket({ tags }: { tags: ReturnType<typeof pricedStaples> }) {
  const { market, comparison: previous, home, ready } = useKitchen();
  const date = market?.date || "";
  const comparable = previous && tags.some(({ key, price }) => price !== null && previous.prices[key] > 0);
  const printedDate = comparable && previous.printedDate !== previous.date ? previous.printedDate : undefined;
  const dates = (
    <>
      <DateLabel day={date} short />
      {comparable && (
        <>
          {" "}
          vs{" "}
          {date.slice(0, 7) === previous.date.slice(0, 7) ? (
            <time dateTime={previous.date}>{Number(previous.date.slice(8))}</time>
          ) : (
            <DateLabel day={previous.date} short />
          )}
        </>
      )}
    </>
  );
  return (
    <section className="mast-market" aria-label="Presyo sa palengke">
      <p className="sr-only">
        DA Bantay Presyo · {regions[home.region]} · {dates}
        {printedDate && <>. Petsa sa PDF ng naunang ulat: <DateLabel day={printedDate} short />.</>}
      </p>
      <dl className="mast-quotes">
        {tags.map(({ key, name, description, unit, price }) => {
          const old = previous?.prices[key];
          const delta =
            price !== null && old != null && old > 0 ? Math.round(price * 100) - Math.round(old * 100) : null;
          const trend = delta === null ? null : priceTrend(delta);
          return (
            <div key={key} title={description}>
              <dt>{name}</dt>
              <dd>
                {price === null ? (
                  <small>{ready ? "Walang ulat" : "Kinukuha…"}</small>
                ) : (
                  <>
                    <span className="mast-amount">₱{Math.round(price).toLocaleString("en-PH")}</span>
                    <span className="mast-unit">/{unit}</span>
                  </>
                )}
                {trend && (
                  <span className="mast-trend" data-trend={trend.direction} title={trend.label}>
                    <trend.icon aria-hidden="true" />
                    <span className="sr-only">{trend.label}</span>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
