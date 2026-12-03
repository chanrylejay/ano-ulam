"use client";

import Image from "next/image";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Plus, Refrigerator, Search, Settings } from "lucide-react";
import { useKitchen } from "./Kitchen";
import { FridgePile } from "./FridgePile";
import { FridgeCase } from "./FridgeCase";
import { defaultFridgeX, fridgeDropsFor } from "@/lib/fridge-drops";
import { rememberFridgePositions, stickerFootprint } from "@/lib/fridge-pile";
import { fridgeArtScale } from "@/lib/fridge-footprints";
import type { Household } from "@/lib/household";
import { matchesIngredient } from "@/lib/meal-finder";
import { englishPantryName, everydayIngredients, pantryGroup, stickerPath } from "@/lib/pantry-stickers";
import { bandByKey } from "@/lib/servings";

const pageSize = 25;
const everydayNames = new Set(everydayIngredients);
const bounceKey = "anoulam.fridgeBounce";
const doubleTapMs = 350;
const doubleTapDistance = 24;
type Zone = "library" | "fridge";
type Point = { x: number; y: number };
type Drag = { name: string; to: Zone };
type Grip = {
  drag: Drag; id: number; start: Point; pointer: Point; offset: Point; layer: DOMRect;
  scale: number; moving: boolean; over: Zone | null; frame: number | null; flight?: Animation;
};
type StickerClick = { button: HTMLButtonElement; time: number; point: Point; tap: boolean };

function Sticker({ name, size = 80 }: { name: string; size?: number }) {
  return <Image src={stickerPath(name)} width={size} height={size} alt="" draggable={false} unoptimized />;
}

function dropTarget(pointer: Point, offset: Point, well: HTMLElement | null) {
  const hit = document.elementFromPoint(pointer.x, pointer.y);
  if (!hit) return null;
  const direct = hit.closest<HTMLElement>("[data-stock-zone]");
  if (direct || !well) return direct;
  const opening = well.getBoundingClientRect();
  const centerX = pointer.x + offset.x;
  if (opening.top < window.innerHeight && opening.bottom > 0 &&
    centerX >= opening.left && centerX <= opening.right && pointer.y + offset.y < opening.top) {
    return well.closest<HTMLElement>("[data-stock-zone]");
  }
  return null;
}

export function StickerFridge({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { home, pantryReady, update, ingredientCatalog } = useKitchen();
  const [announcement, announce] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(0);
  const [dragging, setDragging] = useState<Drag | null>(null);
  const [over, setOver] = useState<Zone | null>(null);
  const [bounce, setBounce] = useState(false);
  const bounceChoice = useRef<boolean | null>(null);
  const bouncePreview = useRef(false);
  const ghost = useRef<HTMLDivElement>(null);
  const follower = useRef<HTMLSpanElement>(null);
  const bin = useRef<HTMLDivElement>(null);
  const releases = useRef(new Map<string, number | undefined>());
  const grip = useRef<Grip | null>(null);
  const blockClick = useRef(false);
  const tapPress = useRef(false);
  const lastClick = useRef<StickerClick | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const followChoice = () => setBounce(bouncePreview.current || (bounceChoice.current ?? !media.matches));
    function restore() {
      try {
        const stored = localStorage.getItem(bounceKey);
        bounceChoice.current = stored === "on" ? true : stored === "off" ? false : null;
      } catch {}
      followChoice();
    }
    const url = new URL(location.href);
    if (url.searchParams.get("bounce") === "on") {
      bouncePreview.current = true;
      url.searchParams.delete("bounce");
      window.history.replaceState(window.history.state, "", url);
    }
    restore();
    function sync(event: StorageEvent) {
      if (event.key === bounceKey || event.key === null) restore();
    }
    media.addEventListener("change", followChoice);
    window.addEventListener("storage", sync);
    return () => { media.removeEventListener("change", followChoice); window.removeEventListener("storage", sync); };
  }, []);
  const drops = useMemo(() => fridgeDropsFor(Object.keys(home.stock).filter(name => ingredientCatalog.has(name)), home.fridgeDrops),
    [home.stock, home.fridgeDrops, ingredientCatalog]);
  const catalog = useMemo(() => Array.from(ingredientCatalog.values()).sort((a, b) => a.name.localeCompare(b.name, "fil")), [ingredientCatalog]);
  const categories = ["Panggisa", "Gulay", "Karne", "Grocery", ...(catalog.some(n => pantryGroup(n) === "Custom") ? ["Custom"] : []), "All"];
  const search = query.trim().toLowerCase();
  const matches = useMemo(() => {
    if (search) return catalog.filter(n => matchesIngredient(n, search) || englishPantryName(n.name).toLowerCase().includes(search));
    if (category !== "All" && category !== "Panggisa") return catalog.filter(n => pantryGroup(n) === category);
    const staples = everydayIngredients.flatMap(name => {
      const need = ingredientCatalog.get(name);
      return need ? [need] : [];
    });
    return category === "Panggisa" ? staples : [...staples, ...catalog.filter(n => !everydayNames.has(n.name))];
  }, [catalog, category, ingredientCatalog, search]);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages - 1);
  const items = matches.slice(current * pageSize, (current + 1) * pageSize);
  function chooseCategory(value: string) {
    setCategory(value);
    setQuery("");
    setPage(0);
  }
  function addToStock(h: Household, name: string, drop?: Point) {
    const stock = { ...h.stock, [name]: { qty: 0, enough: bandByKey(h.band).multiplier } };
    const fridgeDrops = fridgeDropsFor(Object.keys(h.stock), h.fridgeDrops);
    fridgeDrops.push({ name, x: drop?.x ?? defaultFridgeX(name) });
    releases.current.set(name, drop?.y);
    return { ...h, stock, fridgeDrops };
  }
  async function add(name: string, drop?: Point) {
    if (!pantryReady || !ingredientCatalog.has(name)) return;
    let added = false;
    await update(h => {
      added = !h.stock[name];
      return added ? addToStock(h, name, drop) : h;
    });
    announce(added ? name + " added to your fridge." : name + " is already in your fridge.");
  }
  function settledDrops(h: Household) {
    const previous = fridgeDropsFor(Object.keys(h.stock), h.fridgeDrops);
    const floor = bin.current?.querySelector(".fridge-pile");
    const sticker = floor?.querySelector(".stocked-item");
    if (!floor || !sticker) return previous;
    return rememberFridgePositions(previous, parseFloat(getComputedStyle(floor).width), parseFloat(getComputedStyle(sticker).width));
  }
  async function reposition(name: string, x: number, y?: number) {
    await update(h => {
      if (!h.stock[name]) return h;
      const fridgeDrops = settledDrops(h).filter(d => d.name !== name);
      fridgeDrops.push({ name, x });
      releases.current.set(name, y);
      return { ...h, fridgeDrops };
    });
    announce(name + " moved in the fridge.");
  }
  async function changeSticker(name: string, mode: "toggle" | "return") {
    const source = document.activeElement?.closest<HTMLElement>("[data-stock-item]");
    let action: "added" | "returned to ingredients" | undefined;
    await update(h => {
      if (!h.stock[name]) {
        if (mode === "return" || !ingredientCatalog.has(name)) return h;
        action = "added";
        return addToStock(h, name);
      }
      action = "returned to ingredients";
      const stock = { ...h.stock };
      delete stock[name];
      releases.current.delete(name);
      return { ...h, stock, fridgeDrops: settledDrops(h).filter(d => d.name !== name) };
    });
    if (!action) return;
    announce(name + " " + action + ".");
    if (action === "returned to ingredients" && source?.dataset.stockItem === name &&
      (document.activeElement === source || document.activeElement === document.body)) {
      const tile = document.querySelector<HTMLButtonElement>(`[data-library-item="${CSS.escape(name)}"]`);
      (tile || document.getElementById("pantry-search"))?.focus({ preventScroll: true });
    }
  }
  function clickFridgeSticker(event: MouseEvent<HTMLButtonElement>, name: string) {
    const previous = lastClick.current;
    lastClick.current = null;
    if (event.detail === 0) {
      void changeSticker(name, "return");
      return;
    }

    const button = event.currentTarget;
    const tap = tapPress.current;
    const time = event.timeStamp;
    const point = { x: event.clientX, y: event.clientY };
    if (previous?.button === button && previous.tap === tap) {
      // Touch browsers can emit two clicks with detail 1.
      const pair = tap
        ? time - previous.time <= doubleTapMs && Math.hypot(point.x - previous.point.x, point.y - previous.point.y) <= doubleTapDistance
        : event.detail === 2;
      if (pair) {
        void changeSticker(name, "return");
        return;
      }
    }
    lastClick.current = { button, time, point, tap };
    button.focus({ preventScroll: true });
  }
  function cancelDrag() {
    const point = grip.current;
    if (point?.moving) blockClick.current = true;
    if (point?.frame != null) cancelAnimationFrame(point.frame);
    if (point?.flight?.playState === "paused") point.flight.play();
    grip.current = null;
    setDragging(null);
    setOver(null);
  }
  useEffect(() => {
    function pointerdown(event: Event) {
      if (lastClick.current && !lastClick.current.button.contains(event.target as Node)) lastClick.current = null;
    }
    function keydown(event: KeyboardEvent) {
      lastClick.current = null;
      if (event.key === "Escape") cancelDrag();
    }
    function blur() { lastClick.current = null; cancelDrag(); }
    document.addEventListener("pointerdown", pointerdown, true);
    window.addEventListener("keydown", keydown, true);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("pointerdown", pointerdown, true);
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener("blur", blur);
      if (grip.current?.frame != null) cancelAnimationFrame(grip.current.frame);
    };
  }, []);
  function start(event: PointerEvent<HTMLButtonElement>, name: string, to: Zone) {
    if (!event.isPrimary || event.button !== 0 || grip.current || !pantryReady || !ghost.current || !follower.current) return;
    const source = event.currentTarget;
    tapPress.current = event.pointerType === "touch" || event.pointerType === "pen";
    const flight = source.getAnimations?.().find(a => a.id === "fridge-fall");
    flight?.pause();
    const rect = source.querySelector(".sticker-art, .stocked-art")?.getBoundingClientRect() ?? source.getBoundingClientRect();
    const pointer = { x: event.clientX, y: event.clientY };
    const onArt = pointer.x >= rect.left && pointer.x <= rect.right && pointer.y >= rect.top && pointer.y <= rect.bottom;
    const layer = ghost.current.getBoundingClientRect();
    const size = follower.current.getBoundingClientRect().width;
    const offset = onArt ? { x: (.5 - (pointer.x - rect.left) / rect.width) * size,
      y: (.5 - (pointer.y - rect.top) / rect.height) * size } : { x: 0, y: 0 };
    grip.current = { drag: { name, to }, id: event.pointerId, start: pointer, pointer, offset, layer,
      scale: layer.width / ghost.current.offsetWidth || 1, moving: false, over: null, frame: null, flight };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function paintDrag(point: Grip) {
    point.frame = null;
    const { x, y } = point.pointer;
    const zone = dropTarget(point.pointer, point.offset, bin.current)?.dataset.stockZone;
    const target = zone === "fridge" || (zone === "library" && point.drag.to === "library") ? zone : null;
    if (target !== point.over) { point.over = target; setOver(target); }
    if (follower.current) {
      const left = (x + point.offset.x - point.layer.left) / point.scale;
      const top = (y + point.offset.y - point.layer.top) / point.scale;
      follower.current.style.transform = `translate3d(${left}px,${top}px,0) translate(-50%,-50%)`;
    }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const point = grip.current;
    if (!point || point.id !== event.pointerId) return;
    point.pointer = { x: event.clientX, y: event.clientY };
    if (!point.moving) {
      if (Math.hypot(event.clientX - point.start.x, event.clientY - point.start.y) < 5) return;
      lastClick.current = null;
      point.moving = true;
      setDragging(point.drag);
      paintDrag(point);
    } else if (point.frame === null) {
      point.frame = requestAnimationFrame(() => paintDrag(point));
    }
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    const point = grip.current;
    if (!point || point.id !== event.pointerId) return;
    if (!point.moving) {
      cancelDrag();
      // Chrome can omit the compatibility click on the first tap after a touch drag.
      if (point.drag.to === "fridge" && tapPress.current && Math.hypot(event.clientX - point.start.x, event.clientY - point.start.y) < 5) {
        blockClick.current = true;
        lastClick.current = null;
        void changeSticker(point.drag.name, "toggle");
      }
      return;
    }
    const target = dropTarget({ x: event.clientX, y: event.clientY }, point.offset, bin.current);
    if (!target) { cancelDrag(); return; }
    if (point.frame !== null) cancelAnimationFrame(point.frame);
    point.pointer = { x: event.clientX, y: event.clientY };
    paintDrag(point);
    const { name, to } = point.drag;
    let save: Promise<void> | undefined;
    if (target.dataset.stockZone === "library" && to === "library") {
      save = changeSticker(name, "return");
    } else if (target.dataset.stockZone === "fridge") {
      const rect = bin.current?.querySelector(".fridge-pile")?.getBoundingClientRect();
      const alreadyStocked = !!home.stock[name];
      if (target.hasAttribute("data-pocket")) {
        save = alreadyStocked ? reposition(name, drops.find(d => d.name === name)?.x ?? defaultFridgeX(name)) : add(name);
      }
      else if (rect?.width) {
        const x = Math.min(1, Math.max(0, (event.clientX + point.offset.x - rect.left) / rect.width));
        const y = event.clientY + point.offset.y;
        save = alreadyStocked || to === "library" ? reposition(name, x, y) : add(name, { x, y });
      }
    }
    if (!save) { cancelDrag(); return; }
    // Hold the preview at release until the pantry has committed the landing.
    blockClick.current = true;
    grip.current = null;
    setOver(null);
    void save.finally(() => {
      if (point.flight?.playState === "paused") point.flight.play();
      setDragging(current => current === point.drag ? null : current);
    });
  }
  function interrupted(event: PointerEvent<HTMLDivElement>) {
    if (grip.current?.id === event.pointerId) {
      lastClick.current = null;
      cancelDrag();
    }
  }
  return (
    <div className="stock-workbench" data-dragging={dragging?.to}
      onPointerMove={move} onPointerUp={end} onPointerCancel={interrupted} onLostPointerCapture={interrupted}
      onPointerDownCapture={e => { if (e.isPrimary && !grip.current) blockClick.current = false; }}
      onKeyDown={e => {
        if (e.repeat && e.key === "Enter" && e.target instanceof HTMLButtonElement &&
          (e.target.hasAttribute("data-library-item") || e.target.hasAttribute("data-stock-item"))) e.preventDefault();
      }}
      onClickCapture={e => {
        if (blockClick.current && e.detail !== 0) {
          blockClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}>
      <section className="sticker-library" aria-label="Ingredients" data-stock-zone="library"
        data-over={over === "library" || undefined}>
        <div className="library-heading">
          <nav className="sticker-pager" aria-label="Ingredient pages" hidden={!pantryReady || matches.length === 0}>
            <button type="button" aria-label="Previous sticker page" aria-controls="pantry-ingredient-tray" disabled={current === 0} onClick={() => setPage(current - 1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next sticker page" aria-controls="pantry-ingredient-tray" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <span className="sr-only" aria-live="polite" aria-atomic="true">Page {current + 1} of {pages}</span>
          </nav>
          <div className="sticker-browse">
            <div className="sticker-filters" role="group" aria-label="Ingredient categories">
              {categories.map(c => <button type="button" key={c} aria-controls="pantry-ingredient-tray" aria-pressed={(search ? "All" : category) === c} onClick={() => chooseCategory(c)}>{c}</button>)}
            </div>
            <label className="sticker-category-menu">
              <select className="sticker-category" aria-label="Ingredient category" aria-controls="pantry-ingredient-tray" value={search ? "All" : category} onChange={e => chooseCategory(e.target.value)}>
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>
              <ChevronDown size={13} aria-hidden="true" />
            </label>
            <label className="sticker-search"><Search size={15} aria-hidden="true" />
              <input type="search" id="pantry-search" aria-label="Find an ingredient" aria-controls="pantry-ingredient-tray" placeholder="Search" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />
            </label>
          </div>
        </div>
        <div className="sticker-tray" id="pantry-ingredient-tray">
          {pantryReady && items.map(n => {
            const has = !!home.stock[n.name], label = n.name;
            return <div key={n.name} className="sticker-cell" data-stocked={has || undefined}>
              <button type="button" className="sticker-pick" data-library-item={n.name}
                aria-pressed={has} aria-label={label + " in fridge"} title={label}
                onPointerDown={e => {
                  // On phones the artwork is a drag handle. A swipe across the label scrolls the page.
                  if (e.pointerType === "touch" && window.matchMedia("(pointer: coarse) and (max-width: 52rem)").matches &&
                    !(e.target instanceof Element && e.target.closest(".sticker-art"))) return;
                  start(e, n.name, "fridge");
                }}
                onClick={() => { lastClick.current = null; void changeSticker(n.name, "toggle"); }}>
                <span className="sticker-art"><Sticker name={n.name} /></span>
                <span className="sticker-label">{label}</span>
                <span className="sticker-add" aria-hidden="true">{has ? <Check size={12} /> : <Plus size={12} />}</span>
              </button>
            </div>;
          })}
          {!pantryReady && <p className="sticker-empty">Loading your ingredients…</p>}
          {pantryReady && !items.length && <p className="sticker-empty">No ingredients match your search. <button type="button" onClick={() => { setQuery(""); setCategory("All"); }}>Show all ingredients</button></p>}
        </div>
      </section>
      <section className="fridge-column" id="pantry-fridge" tabIndex={-1} aria-labelledby="fridge-title">
        <button type="button" className="fridge-settings-button" data-stock-zone="fridge"
          aria-label="Kitchen Settings" aria-haspopup="dialog" aria-controls="kitchen-settings" title="Kitchen Settings"
          onClick={e => {
            e.currentTarget.focus({ preventScroll: true });
            onOpenSettings();
          }}>
          <Settings size={21} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <FridgeCase over={over === "fridge"}>
          <FridgePile bin={bin} drops={drops} releases={releases} ready={pantryReady} bounce={bounce}>
            <Tooltip.Provider delayDuration={180}>
              {drops.map(({ name, x }) => (
                <Tooltip.Root key={name}>
                  <Tooltip.Trigger asChild>
                    <button type="button" className="stocked-item" data-stock-item={name}
                      data-lifted={dragging?.name === name && dragging.to === "library" || undefined}
                      aria-label={"Remove " + name + " from fridge"} aria-describedby="fridge-sticker-help"
                      aria-keyshortcuts="Delete ArrowLeft ArrowRight"
                      onKeyDown={e => {
                        if (e.key === "Delete") {
                          e.preventDefault();
                          if (!e.repeat) void changeSticker(name, "return");
                        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                          e.preventDefault();
                          void reposition(name, Math.max(0, Math.min(1, x + (e.key === "ArrowLeft" ? -.1 : .1))));
                        }
                      }}
                      onPointerDown={e => start(e, name, "library")} onClick={e => clickFridgeSticker(e, name)}>
                      <span className="stocked-art"><Sticker name={name} size={80} /></span>
                    </button>
                  </Tooltip.Trigger>
                  {!dragging && <Tooltip.Portal>
                    <div className="fridge-name-layer">
                      <Tooltip.Content className="fridge-sticker-name" side="top" sideOffset={3}
                        collisionPadding={8} hideWhenDetached updatePositionStrategy="always">{name}</Tooltip.Content>
                    </div>
                  </Tooltip.Portal>}
                </Tooltip.Root>
              ))}
            </Tooltip.Provider>
          </FridgePile>
        </FridgeCase>
        <p id="fridge-sticker-help" className="sr-only">Press Enter, Space, or Delete to remove. Use the left and right arrow keys to move.</p>
        <p className="sr-only" role="status" aria-atomic="true">{announcement}</p>
      </section>
      <div className="sticker-drag-layer" ref={ghost} aria-hidden="true">
        <span ref={follower}>{dragging && <span className="held-sticker" data-from-fridge={dragging.to === "library" || undefined}
          style={{ "--art-tilt": stickerFootprint(dragging.name).tilt + "deg", "--art-scale": fridgeArtScale } as CSSProperties}>
          <Sticker name={dragging.name} />
        </span>}</span>
      </div>
      {dragging && <div className="pocket-drop" data-stock-zone={dragging.to} data-pocket="" data-over={over === dragging.to || undefined} aria-hidden="true">
        {dragging.to === "fridge" ? <><Refrigerator size={18} /> Drop in fridge</> : <><ArrowLeft size={18} /> Return to ingredients</>}
      </div>}
    </div>
  );
}
