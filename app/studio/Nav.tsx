import { useLayoutEffect, useRef, type ReactNode } from "react";
export function Nav({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = ref.current!,
      line = nav.querySelector("i")!;
    const update = () => {
      const active = nav.querySelector<HTMLButtonElement>(
        '[aria-pressed="true"]',
      );
      if (!active) return;
      const margin = nav.clientWidth <= 554 ? 0.18 : 0;
      line.style.width = active.offsetWidth * (1 - 2 * margin) + "px";
      line.style.transform =
        "translate3d(" +
        (active.offsetLeft + active.offsetWidth * margin) +
        "px," +
        (active.offsetTop + active.offsetHeight - line.offsetHeight + 1) +
        "px,0)";
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(nav);
    nav.querySelectorAll("button").forEach((button) => resize.observe(button));
    return () => resize.disconnect();
  }, [children]);
  return (
    <nav ref={ref}>
      {children}
      <i aria-hidden />
    </nav>
  );
}
