import type { PointerEvent } from "react";

// One short-lived animation per surface. Pointer events only set the target.
function follow(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>(".physical")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pack = root.classList.contains("wrapper");
  let x = 0,
    y = 0,
    lift = 0,
    tx = 0,
    ty = 0,
    active = 0,
    frame = 0,
    last = 0;
  function tick(now: number) {
    frame = 0;
    if (!root.isConnected) return;
    if (reduced.matches) active = tx = ty = 0;
    const dt = last ? Math.min(50, now - last) : 16;
    last = now;
    const alpha = 1 - Math.exp(-dt / (active ? 46 : 90));
    x += (tx - x) * alpha;
    y += (ty - y) * alpha;
    lift += (active - lift) * alpha;
    const settled =
      reduced.matches ||
      Math.max(Math.abs(x - tx), Math.abs(y - ty), Math.abs(lift - active)) <
        0.001;
    if (settled) {
      x = tx;
      y = ty;
      lift = active;
      last = 0;
    }
    const shine = body.querySelector<HTMLElement>(".glare");
    const spectrum = body.querySelector<HTMLElement>(".diffraction");
    if (spectrum)
      spectrum.style.transform =
        active || !settled ? `rotate(${x * 41 + y * 29}deg)` : "";
    if (settled && !active) {
      body.style.removeProperty("transform");
      shine?.removeAttribute("style");
      root.removeAttribute("data-moving");
      return;
    }
    const angle = pack ? 6 : 8;
    body.style.transform = `translate3d(${x * 1.35}%,${y * 1.1 - lift * 1.6}%,0) rotateX(${-y * angle * 0.82}deg) rotateY(${x * angle}deg) scale(${1 + lift * 0.024})`;
    if (shine) {
      // Soft studio light stays fixed relative to the foil, away from the cursor.
      shine.style.transform = pack
        ? `translateX(${-x * 2.6}%) rotate(${y * 1.25}deg)`
        : `translate3d(${x * 20}%,${y * 21}%,0) rotate(${-24 + x * 18 - y * 9}deg)`;
      shine.style.opacity = String(lift);
    }
    if (!settled) frame = requestAnimationFrame(tick);
  }
  function target(a: number, b: number, on: number) {
    tx = a;
    ty = b;
    active = on;
    if (!root.hasAttribute("data-moving")) root.dataset.moving = "";
    if (!frame) frame = requestAnimationFrame(tick);
  }
  return { target, reduced };
}
const motions = new WeakMap<HTMLElement, ReturnType<typeof follow>>();
function move(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  let motion = motions.get(el);
  if (!motion) {
    motion = follow(el);
    motions.set(el, motion);
  }
  if (motion.reduced.matches) return;
  const r = el.getBoundingClientRect();
  const axis = (v: number) => Math.max(-1, Math.min(1, 2 * v - 1));
  motion.target(
    axis((e.clientX - r.left) / r.width),
    axis((e.clientY - r.top) / r.height),
    1,
  );
}
function release(e: PointerEvent<HTMLElement>) {
  motions.get(e.currentTarget)?.target(0, 0, 0);
}
export const hover = {
  onPointerEnter: move,
  onPointerMove: move,
  onPointerLeave: release,
  onPointerCancel: release,
  onPointerUp: (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") release(e);
  },
};
