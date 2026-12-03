"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowLeft } from "lucide-react";
import { useKitchen } from "@/components/Kitchen";
import { Frame } from "@/components/KitchenShell";
import { KitchenSettings } from "@/components/KitchenSettings";
import { PantryPriceBook } from "@/components/PantryPriceBook";
import { StickerFridge } from "@/components/StickerFridge";
import "./fridge.css";
import "./kitchen-settings.css";
import "./avoid-preferences.css";
import "./price-book.css";

export default function Pantry() {
  const { pantryReady, ingredientCatalog } = useKitchen();
  const [priceIngredient, setPriceIngredient] = useState<string | null>(null);
  const [priceBookOpen, setPriceBookOpen] = useState(false);
  const settings = useRef<HTMLDialogElement>(null);
  const priceBook = useRef<HTMLDialogElement>(null);
  const priceOpener = useRef<HTMLElement | null>(null);
  const pantryTitle = useRef<HTMLHeadingElement>(null);
  const linked = useRef(false);
  useLayoutEffect(() => {
    if (priceBookOpen && priceBook.current && !priceBook.current.open) priceBook.current.showModal();
  }, [priceBookOpen]);
  useEffect(() => {
    if (!pantryReady || linked.current) return;
    linked.current = true;
    const params = new URLSearchParams(location.search);
    const name = params.get("item");
    if (params.get("presyo") === "1" && name && ingredientCatalog.has(name)) {
      pantryTitle.current?.focus({ preventScroll: true });
      priceOpener.current = pantryTitle.current;
      setPriceIngredient(name);
      setPriceBookOpen(true);
    }
  }, [ingredientCatalog, pantryReady]);
  return (
    <Frame>
      <header className="pantry-banner" lang="en">
        <div className="pantry-intro">
          <Link className="pantry-home" href="/"><ArrowLeft size={15} aria-hidden="true" /> Home</Link>
          <h1 ref={pantryTitle} tabIndex={-1} lang="fil">Ano ang nasa <em>ref mo?</em></h1>
          <p>
            <span className="pantry-drag-prompt">Drag your ingredients into the </span>
            <span className="pantry-tap-prompt">Tap an ingredient to add it to your </span>
            <a className="fridge-jump" href="#pantry-fridge" aria-label="Go to your refrigerator">
              refrigerator.<ArrowDownRight size={16} strokeWidth={2} aria-hidden="true" />
            </a>
          </p>
          <div className="pantry-still-life" aria-hidden="true">
            <Image className="pantry-tomato" src="/ingredient-stickers/tomato.webp" alt="" width={184} height={184} draggable={false} unoptimized />
            <Image className="pantry-onion" src="/ingredient-stickers/onion.webp" alt="" width={184} height={184} draggable={false} unoptimized />
            <Image className="pantry-garlic" src="/ingredient-stickers/garlic.webp" alt="" width={184} height={184} draggable={false} unoptimized />
          </div>
        </div>
      </header>
      <main id="main-content" className="pantry-studio" lang="en">
        <StickerFridge onOpenSettings={() => settings.current?.showModal()} />
        <KitchenSettings dialogRef={settings} priceBookOpen={priceBookOpen} onRecordPrices={opener => {
          priceOpener.current = opener;
          setPriceIngredient(null);
          setPriceBookOpen(true);
        }} />
        <PantryPriceBook dialogRef={priceBook} active={priceBookOpen} initialIngredient={priceIngredient} onDismiss={() => {
          setPriceBookOpen(false);
          setPriceIngredient(null);
          priceOpener.current?.focus({ preventScroll: true });
        }} />
      </main>
    </Frame>
  );
}
