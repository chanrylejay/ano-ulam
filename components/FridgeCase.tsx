"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

type Press = { id: number; x: number; y: number };
type FridgePointer = PointerEvent<HTMLDivElement>;

export function FridgeCase({ over, children }: { over: boolean; children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);
  const tool = useRef<HTMLSpanElement>(null);
  const blade = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const activeSwing = useRef<Animation | null>(null);
  const press = useRef<Press | null>(null);

  useEffect(() => {
    // When the board moves under a stationary mouse, let the native cursor take over.
    function resetPointer() {
      layer.current?.parentElement?.removeAttribute("data-knife-hover");
      press.current = null;
    }
    window.addEventListener("blur", resetPointer);
    window.addEventListener("resize", resetPointer);
    window.addEventListener("scroll", resetPointer, true);
    return () => {
      window.removeEventListener("blur", resetPointer);
      window.removeEventListener("resize", resetPointer);
      window.removeEventListener("scroll", resetPointer, true);
    };
  }, []);

  function place(event: FridgePointer) {
    if (!layer.current || !tool.current) return false;
    const bounds = layer.current.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const inside = bounds.width > 0 && x >= 0 && x <= bounds.width && y >= 0 && y <= bounds.height;
    event.currentTarget.toggleAttribute("data-knife-hover", inside && event.pointerType === "mouse");
    if (!inside) return false;
    // Keep the tip on the pointer and the blade the same size at the site's desktop zoom.
    const scale = layer.current.clientWidth / bounds.width;
    tool.current.style.transform = `translate3d(${x * scale}px, ${y * scale}px, 0) scale(${scale})`;
    return true;
  }

  function start(event: FridgePointer) {
    if (event.isPrimary && event.button === 0 && place(event)) {
      press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }

  function move(event: FridgePointer) {
    if (!event.isPrimary) return;
    if (event.pointerType === "mouse") place(event);
    const down = press.current;
    if (down?.id === event.pointerId && Math.hypot(event.clientX - down.x, event.clientY - down.y) >= 5) {
      press.current = null;
    }
  }

  function finish(event: FridgePointer) {
    const down = press.current;
    if (!down || down.id !== event.pointerId || event.button !== 0) return;
    press.current = null;
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) >= 5 || !place(event) || !blade.current || !trail.current) return;

    const fridge = event.currentTarget;
    const knife = blade.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A second cut starts from the blade's current angle, even halfway through the first.
    const from = getComputedStyle(knife).transform;
    for (const animation of [...knife.getAnimations(), ...trail.current.getAnimations()]) animation.cancel();
    fridge.dataset.slicing = event.pointerType === "mouse" ? "mouse" : "tap";
    const duration = reduced ? 240 : 380;
    const swing = knife.animate([
      { transform: from, easing: "ease-out" },
      { offset: .23, transform: reduced ? "rotate(7deg)" : "translate(5px, -5px) rotate(32deg)", easing: "cubic-bezier(.42, 0, .24, 1)" },
      { offset: .57, transform: reduced ? "rotate(-23deg)" : "translate(-9px, 9px) rotate(-55deg)", easing: "cubic-bezier(.2, .75, .32, 1)" },
      { transform: "none" },
    ], duration);
    swing.id = "fridge-knife-swing";
    activeSwing.current = swing;
    swing.onfinish = () => {
      if (activeSwing.current === swing) {
        activeSwing.current = null;
        delete fridge.dataset.slicing;
      }
    };
    if (!reduced) {
      const arc = trail.current.animate([
        { opacity: 0, transform: "rotate(-41deg) scaleX(.25)", offset: .22 },
        { opacity: .8, transform: "rotate(-46deg) scaleX(1)", offset: .54 },
        { opacity: 0, transform: "rotate(-50deg) scaleX(1.12)", offset: .86 },
      ], duration);
      arc.id = "fridge-knife-trail";
    }
  }

  return <div className="fridge-case" data-stock-zone="fridge" data-over={over || undefined}
    onPointerEnter={move} onPointerMoveCapture={move} onPointerDownCapture={start} onPointerUpCapture={finish}
    onPointerCancelCapture={e => { if (press.current?.id === e.pointerId) press.current = null; }}
    onPointerLeave={e => {
      e.currentTarget.removeAttribute("data-knife-hover");
      if (press.current?.id === e.pointerId) press.current = null;
    }}>
    {children}
    <div className="fridge-slice-layer" ref={layer} aria-hidden="true">
      <span ref={tool} className="fridge-slice">
        <span className="fridge-slice-trail" ref={trail} />
        <span className="fridge-slice-blade" ref={blade} />
      </span>
    </div>
  </div>;
}
