"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ArrowDownToLine } from "lucide-react";
import type { FridgeDrop } from "@/lib/fridge-drops";
import { fridgeArtScale } from "@/lib/fridge-footprints";
import { fitFridgePile } from "@/lib/fridge-pile";

type AirSpace = { floor: HTMLElement; width: number; size: number; left: number; bottom: number };
type Position = { left: number; bottom: number };
const down = "cubic-bezier(.333333,0,.666667,.333333)";
const up = "cubic-bezier(.333333,.666667,.666667,1)";
const gravity = .0065; // CSS pixels per millisecond squared
const flightTime = (height: number) => Math.sqrt(2 * height / gravity);

function stopFall(button: HTMLElement) {
  button.getAnimations?.().filter(a => a.id === "fridge-fall").forEach(a => a.cancel());
  button.removeAttribute("data-above-rim");
}

function fall(button: HTMLElement, start: Position, path: Position[], released = false, air?: AirSpace) {
  const contact = path[0], rest = path[path.length - 1];
  const height = Math.max(0, start.bottom - contact.bottom);
  const approachX = Math.abs(start.left - contact.left);
  const sliding = path.length > 1;
  if ((!sliding && height < 1 && approachX <= 1) || !button.animate) return;
  const track: { time: number; frame: Keyframe }[] = [];
  let time = 0;
  function frame(point: Position, easing: string, lean = 0, squash = 0) {
    const y = rest.bottom - point.bottom;
    const transform = sliding || approachX > .01
      ? `translate(${point.left - rest.left}px,${y}px) rotate(${lean}deg)` : `translateY(${y}px)`;
    const key = { time, frame: { transform, scale: `${1 + squash / 2} ${1 - squash}`, easing } };
    if (track.length && track[track.length - 1].time === time) track.pop();
    track.push(key);
  }
  frame({ left: start.left, bottom: contact.bottom + height }, down);
  time = Math.max(flightTime(height), approachX > 1 ? Math.min(220, approachX * 4) : 0);
  let lean = 0;
  let impactHeight = height;
  if (sliding) {
    // A glancing hit redirects some of the fall along the painted outline.
    // Carry speed between bends so the sticker doesn't pause at every contact.
    frame(contact, "linear");
    let speed = Math.min(.28, .09 + Math.sqrt(2 * gravity * height) * .12);
    for (let i = 1; i < path.length; i++) {
      const previous = path[i - 1], next = path[i];
      const dx = next.left - previous.left, drop = previous.bottom - next.bottom;
      const distance = Math.hypot(dx, drop);
      const nextSpeed = Math.min(1.7, Math.sqrt(Math.max(.09 ** 2, speed ** 2 + 2 * gravity * drop * .7)));
      time += 2 * distance / (speed + nextSpeed);
      speed = nextSpeed;
      lean = Math.max(-7, Math.min(7, (next.left - contact.left) * .3));
      frame(next, "linear", lean);
      const verticalSpeed = speed * Math.max(0, drop) / distance;
      impactHeight = verticalSpeed ** 2 / (2 * gravity);
    }
  }
  const restitution = released ? .46 : .28;
  for (let hop = impactHeight * restitution ** 2; hop >= 1; hop *= restitution ** 2) {
    frame(rest, "linear", lean);
    time += 16;
    frame(rest, up, lean, Math.min(.08, hop / 550));
    lean *= -.15;
    time += flightTime(hop);
    frame({ left: rest.left, bottom: rest.bottom + hop }, down, lean);
    time += flightTime(hop);
  }
  if (Math.abs(lean) > 1) {
    frame(rest, up, lean);
    time += 75;
  }
  frame(rest, "linear");
  // Keep the same grabbable button in view while a release from above crosses the rim.
  function alignWithPile() {
    if (!air) return;
    const bounds = air.floor.getBoundingClientRect();
    const scale = bounds.width / air.width;
    button.style.setProperty("--flight-x", bounds.left / scale + air.left + "px");
    button.style.setProperty("--flight-y", bounds.bottom / scale - air.bottom - air.size + "px");
  }
  if (air) {
    alignWithPile();
    button.setAttribute("data-above-rim", "");
    window.addEventListener("scroll", alignWithPile, { capture: true, passive: true });
  }
  // Give small unsupported drops enough screen time to read as a fall.
  const duration = released ? Math.max(165, time * 1.18) : Math.max(285, time * 1.32);
  const animation = button.animate(track.map(k => ({ ...k.frame, offset: k.time / time })), { duration });
  animation.id = "fridge-fall";
  if (air) {
    const finish = () => {
      window.removeEventListener("scroll", alignWithPile, true);
      if (!button.getAnimations().some(a => a.id === "fridge-fall")) button.removeAttribute("data-above-rim");
    };
    void animation.finished.then(finish, finish);
  }
}

export function FridgePile({ bin, drops, releases, ready, bounce, children }: {
  bin: RefObject<HTMLDivElement>;
  drops: FridgeDrop[];
  releases: RefObject<Map<string, number | undefined>>;
  ready: boolean;
  bounce: boolean;
  children: ReactNode;
}) {
  const bed = useRef<HTMLDivElement>(null);
  const last = useRef<{ width: number; height: number; maxSize: number; size: number; drops: FridgeDrop[]; bounce: boolean; positions: Map<string, Position> }>();
  useLayoutEffect(() => {
    const well = bin.current, floor = bed.current, arrivals = releases.current;
    if (!well || !floor || !arrivals) return;
    const workbench = well.closest<HTMLElement>(".stock-workbench");
    const buttons = Array.from(floor.querySelectorAll<HTMLButtonElement>("[data-stock-item]"));
    if (!buttons.length) {
      workbench?.style.removeProperty("--packed-sticker-size");
      last.current = undefined;
      return;
    }
    const layout = () => {
      const width = parseFloat(getComputedStyle(floor).width);
      const height = well.clientHeight;
      const maxSize = parseFloat(getComputedStyle(buttons[0]).maxWidth);
      if (!width || !height || !maxSize) return;
      const before = last.current;
      const resized = before?.width !== width || before.height !== height || before.maxSize !== maxSize;
      if (!resized && before.drops === drops && before.bounce === bounce && !arrivals.size) return;
      const { size, pieces } = fitFridgePile(drops, width, maxSize, height);
      // Start from the visible positions, including when a crowded fridge needs smaller stickers.
      const from = pieces.map((piece, i) => {
        const previous = before?.positions.get(piece.name);
        if (!bounce || resized || !previous || arrivals.has(piece.name) ||
            (before.size === size && Math.abs(previous.left - piece.left) < .01 && Math.abs(previous.bottom - piece.bottom) < .01)) return;
        return buttons[i].getBoundingClientRect();
      });
      workbench?.style.setProperty("--packed-sticker-size", size + "px");
      pieces.forEach((piece, index) => {
        const button = buttons[index];
        button.style.left = piece.left + "px";
        button.style.bottom = piece.bottom + "px";
        button.style.setProperty("--art-pad", piece.pad + "px");
        button.style.setProperty("--art-tilt", piece.tilt + "deg");
        if (!bounce || resized || arrivals.has(piece.name) || from[index]) stopFall(button);
      });
      last.current = { width, height, maxSize, size, drops, bounce, positions: new Map(pieces.map(p => [p.name, p])) };
      if (!arrivals.size && !from.some(Boolean)) return;
      const wellRect = well.getBoundingClientRect();
      const scale = floor.getBoundingClientRect().width / width;
      pieces.forEach((piece, index) => {
        const old = from[index], released = arrivals.has(piece.name);
        if (!bounce || (!released && !old)) return;
        const button = buttons[index];
        const rect = button.getBoundingClientRect();
        const releaseY = arrivals.get(piece.name);
        const startTop = old ? old.top + (old.height - rect.height) / 2
          : releaseY === undefined ? wellRect.top : releaseY - rect.height / 2 - piece.pad * scale;
        const left = old ? piece.left + (old.left - rect.left + (old.width - rect.width) / 2) / scale : piece.path[0].left;
        const start = { left, bottom: piece.bottom + (rect.top - startTop) / scale };
        // After a support change, skip any part of the route already above the sticker.
        const first = released ? 0 : piece.path.findIndex(p => p.bottom <= start.bottom + 1);
        const path = first < 0 ? [piece] : piece.path.slice(first);
        const air = startTop < wellRect.top ? { floor, width, size, left: piece.left, bottom: piece.bottom } : undefined;
        fall(button, start, path, released, air);
      });
      arrivals.clear();
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(well);
    observer.observe(buttons[0]);
    return () => observer.disconnect();
  }, [bin, drops, releases, bounce]);

  return <div className="fridge-bin" ref={bin}>
    <div className="fridge-mark" data-occupied={drops.length > 0 || undefined}>
      <h2 id="fridge-title">Your <em>fridge</em></h2>
      {!drops.length && <p><ArrowDownToLine size={15} aria-hidden="true" />{ready ? <>
        <span className="pantry-drag-prompt">Drop stickers here</span>
        <span className="pantry-tap-prompt">Choose an ingredient to get started</span>
      </> : "Loading…"}</p>}
    </div>
    <div className="fridge-pile" ref={bed} style={{ "--art-scale": fridgeArtScale } as CSSProperties}>{children}</div>
  </div>;
}
