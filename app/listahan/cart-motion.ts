const preferenceKey = "anoulam.cart-motion";
let temporaryChoice: boolean | undefined;

export function cartMotionEnabled(): boolean {
  if (temporaryChoice !== undefined) return temporaryChoice;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === "on" || saved === "off") return saved === "on";
  } catch { /* Use the session choice if storage is unavailable. */ }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setCartMotion(enabled: boolean) {
  try {
    localStorage.setItem(preferenceKey, enabled ? "on" : "off");
    temporaryChoice = undefined;
  }
  catch { temporaryChoice = enabled; }
  window.dispatchEvent(new Event(preferenceKey));
}

export function subscribeCartMotion(notify: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync = (event: StorageEvent) => { if (event.key === preferenceKey || event.key === null) notify(); };
  media.addEventListener("change", notify);
  window.addEventListener("storage", sync);
  window.addEventListener(preferenceKey, notify);
  return () => {
    media.removeEventListener("change", notify);
    window.removeEventListener("storage", sync);
    window.removeEventListener(preferenceKey, notify);
  };
}

function visibleCenter(rect: DOMRect) {
  if (!rect.width || !rect.height) return null;

  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  const bottom = top + (viewport?.height ?? window.innerHeight);

  return x >= left && x < right && y >= top && y < bottom ? { x, y } : null;
}

function cartDestination(target: HTMLButtonElement) {
  const icon = target.querySelector("[data-cart-slot]") ?? target.querySelector("svg");
  return (icon && visibleCenter(icon.getBoundingClientRect())) || visibleCenter(target.getBoundingClientRect());
}

function bounceCartCount(target: HTMLButtonElement, signal: AbortSignal, delay = 0) {
  const count = target.querySelector<HTMLElement>("[data-cart-count]");
  if (!count || signal.aborted) return;

  const id = "cart-count-bounce";
  count.getAnimations().find((animation) => animation.id === id)?.cancel();
  const glyph = target.querySelector<SVGElement>("[data-cart-glyph]");
  const bounce = count.animate([
    { scale: "1", easing: "ease-out" },
    { scale: glyph ? "1.09" : "1.18", offset: .34, easing: "ease-in-out" },
    { scale: ".96", offset: .72, easing: "ease-out" },
    { scale: "1" },
  ], { id, duration: 240, delay });
  const previousCatch = glyph?.getAnimations().find(animation => animation.id === "cart-catch");
  previousCatch?.cancel();
  const catchMotion = glyph?.animate([
    { transform: "translateY(0) rotate(0deg)" },
    { transform: "translateY(4px) rotate(14deg)", offset: .23 },
    { transform: "translateY(-1px) rotate(-5deg)", offset: .65 },
    { transform: "translateY(0) rotate(0deg)" },
  ], { id: "cart-catch", duration: 240, delay, easing: "ease-out" });
  const cancel = () => { bounce.cancel(); catchMotion?.cancel(); };
  const cleanUp = () => signal.removeEventListener("abort", cancel);
  signal.addEventListener("abort", cancel, { once: true });
  void bounce.finished.then(cleanUp, cleanUp);
}

// The small orange plus is visible even when a sticker is still on its way from the server.
function flightSticker(src: string) {
  const sticker = document.createElement("span");
  sticker.className = "cart-flight-sticker";
  const image = new Image();
  image.alt = "";
  const reveal = () => { sticker.dataset.loaded = ""; };
  image.addEventListener("load", reveal, { once: true });
  image.src = src;
  sticker.append(image);
  if (image.complete && image.naturalWidth) reveal();
  return sticker;
}

function flySticker(
  sticker: HTMLElement,
  target: HTMLButtonElement,
  rect: DOMRect,
  destination: { x: number; y: number },
  signal: AbortSignal,
  batch?: { index: number; count: number },
) {
  sticker.setAttribute("aria-hidden", "true");
  const pageZoom = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("zoom")) || 1;
  Object.assign(sticker.style, {
    // The measured rectangles already account for the page's CSS zoom.
    zoom: String(1 / pageZoom),
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    objectFit: "contain",
    filter: "drop-shadow(0 2px 2px rgb(62 39 21 / .3))",
    pointerEvents: "none",
    zIndex: "80",
  });

  const dx = destination.x - (rect.left + rect.width / 2);
  const dy = destination.y - (rect.top + rect.height / 2);
  // Approach the basket from below so the sticker stays clear of the header artwork.
  const bend = Math.min(72, Math.abs(dx) * .14, Math.abs(dy) * .23);
  const turn = dx < 0 ? -10 : 10;
  const fan = batch ? 18 + (batch.index - (batch.count - 1) / 2) * 25 : 0;
  const lift = Math.min(15, Math.max(0, destination.y - 8));
  const keyframes = [0, .125, .25, .375, .5, .625, .75, .84, .90, .93, .95, .965, .98, .99, 1].map((progress) => {
    const travel = batch ? Math.min(1, progress / .93) : progress;
    const arc = 4 * travel * (1 - travel);
    // Cross the rim from the side, then drop inside as the basket tips.
    const rim = batch ? travel * Math.min(1, (1 - progress) / .10) : 0;
    const x = dx * travel + fan * arc - 22 * rim;
    const y = dy * travel + bend * arc - lift * rim;
    const landing = Math.max(0, batch ? (progress - .955) / .045 : (progress - .84) / .16);
    const scale = batch ? 1 - .24 * progress - .55 * landing : 1 - .16 * progress - .63 * landing;
    return {
      offset: progress,
      transform: `translate3d(${x}px, ${y}px, 0) rotate(${turn * arc}deg) scale(${scale})`,
      opacity: Math.min(1, (1 - progress) / (batch ? .012 : .025), batch ? progress / .1 : 1),
    };
  });

  document.body.append(sticker);
  const duration = batch ? 560 : 440;
  const delay = batch ? batch.index * 80 : 0;
  const flight = sticker.animate(keyframes, {
    id: "cart-sticker-flight", duration, delay,
    fill: "backwards", easing: "cubic-bezier(.32, .08, .45, .95)",
  });
  if (batch && batch.index === batch.count - 1) {
    bounceCartCount(target, signal, delay + duration * .82);
  }
  const cancel = () => flight.cancel();
  signal.addEventListener("abort", cancel, { once: true });

  function cleanUp() {
    signal.removeEventListener("abort", cancel);
    sticker.remove();
  }

  void flight.finished.then(() => {
    cleanUp();
    if (!batch && cartMotionEnabled() && target.isConnected && cartDestination(target)) {
      bounceCartCount(target, signal);
    }
  }, cleanUp);
}

// A dish button represents several groceries. A short trail shows the actual ingredients being added.
export function animateRecipeCartAdd(button: HTMLButtonElement, urls: string[], target: HTMLButtonElement, signal: AbortSignal) {
  if (signal.aborted || !button.isConnected || !target.isConnected || !cartMotionEnabled() || typeof target.animate !== "function") return;
  const origin = visibleCenter((button.querySelector("svg") ?? button).getBoundingClientRect());
  const destination = cartDestination(target);
  if (!destination) return;
  const stickers = urls.slice(0, 3);
  if (!stickers.length || !origin) { bounceCartCount(target, signal); return; }
  const size = Math.min(46, Math.max(36, button.getBoundingClientRect().height + 6));
  const rect = new DOMRect(origin.x - size / 2, origin.y - size / 2, size, size);
  stickers.forEach((src, index) => flySticker(flightSticker(src), target, rect, destination, signal, { index, count: stickers.length }));
}

export function animateCartAdd(source: HTMLImageElement | null, target: HTMLButtonElement | null, signal: AbortSignal): void {
  if (signal.aborted || !target?.isConnected || !cartMotionEnabled() || typeof target.animate !== "function") return;

  const destination = cartDestination(target);
  if (!destination) return;

  const src = source?.currentSrc || source?.src;
  const rect = source?.getBoundingClientRect();
  if (!source || !src || !rect || !visibleCenter(rect)) {
    bounceCartCount(target, signal);
    return;
  }

  flySticker(flightSticker(src), target, rect, destination, signal);
}
