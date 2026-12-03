"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroDishPhoto } from "./HeroDishPhoto";
import { HomeMarket } from "./HomeMarket";
import { DateLabel } from "./KitchenShell";
import { dishPhoto } from "@/lib/dish-photos";
import type { Basket } from "@/lib/basket";
import type { pricedStaples } from "@/lib/market-summary";

type Props = {
  day: string;
  pantryCount: number;
  recipeId?: string;
  dishName: string;
  basket?: Basket;
  ready: boolean;
  receiptHref: string;
  priceTags: ReturnType<typeof pricedStaples>;
};

export function HomeHeader({
  day,
  pantryCount,
  recipeId,
  dishName,
  basket,
  ready,
  receiptHref,
  priceTags,
}: Props) {
  const photo = recipeId ? dishPhoto(recipeId) : undefined;
  const cost = basket?.cents ?? null;
  const dish = (
    <>
      {(photo || !ready) && (
        <div className="mast-art">
          {photo && <HeroDishPhoto recipeId={recipeId} photo={photo} />}
        </div>
      )}
      <span className="mast-caption">
        <span id="mast-dish-name" className="mast-dish">
          {dishName || (ready ? "Walang pasok na ulam ngayon" : "Hinahanap ang ulam…")}
        </span>
        {basket && (
          <span id="mast-dish-cost" className="mast-cost">
            <span aria-hidden="true"> · </span>
            {cost === null ? "Kulang ang presyo" : (
              <>
                <span className="sr-only">Tantiyang bibilhin </span>
                <strong>₱{Math.round(cost / 100).toLocaleString("en-PH")}</strong>
              </>
            )}
          </span>
        )}
      </span>
    </>
  );

  return (
    <header className="home-mast">
      <div className="mast-band">
        <div className="mast-story" data-no-photo={(ready && !photo) || undefined}>
          <div className="mast-brand">
            <h1 className="mast-title">
              <span className="sr-only">ma, Ano ulam?</span>
              <Image
                className="mast-lettering"
                src="/ma-ano-ulam-wordmark.webp"
                alt=""
                width={752}
                height={357}
                priority
                unoptimized
              />
            </h1>
            <Link href="/pantry" className="mast-pantry-link" lang="fil" aria-describedby="mast-pantry-stock">
              <strong>Murahan mo pa <ArrowRight aria-hidden="true" /></strong>
              <span>Ano nasa ref mo?</span>
            </Link>
            <span id="mast-pantry-stock" className="sr-only">{pantryCount} sangkap sa pantry.</span>
          </div>
          <span className="mast-day" lang="en">
            {day ? <DateLabel day={day} locale="en-PH" monthDay="long" /> : "Today"}
          </span>
          <div className="mast-serving">
            {dishName || ready ? (
              <a
                className="mast-dish-link"
                href={receiptHref}
                aria-labelledby="mast-dish-name"
                aria-describedby={basket ? "mast-dish-cost" : undefined}
              >
                {dish}
              </a>
            ) : dish}
          </div>
          <HomeMarket tags={priceTags} />
        </div>
      </div>
    </header>
  );
}
