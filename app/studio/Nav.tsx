import { present } from "../../art/Inspect";
import { LuMenu, LuX } from "react-icons/lu";
import { useText } from "../../art/context";
import { useState, useLayoutEffect, useRef, type ReactNode } from "react";
export function Nav({
  children,
  notice,
}: {
  children: ReactNode;
  notice: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const t = useText(),
    drawer = useRef<HTMLDialogElement>(null);
  const [mobile, setMobile] = useState(false),
    [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const media = matchMedia("(max-width: 800px)");
    const sync = () => {
      setMobile(media.matches);
      setOpen(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useLayoutEffect(() => {
    if (mobile) return;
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
  }, [children, mobile]);
  if (mobile)
    return (
      <>
        <button
          className="icon"
          data-notice={notice || undefined}
          aria-description={
            notice ? t("Nouvelles activités", "New activity") : undefined
          }
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="mobileMenu"
          onClick={() => {
            present(drawer.current);
            setOpen(true);
          }}
        >
          <LuMenu size={24} strokeWidth={1.6} />
        </button>
        <dialog
          id="mobileMenu"
          className="drawer"
          ref={drawer}
          aria-label="Menu"
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === drawer.current) drawer.current.close();
          }}
        >
          <div>
            <div className="bookTop">
              <small>Menu</small>
              <button
                aria-label={t("Fermer", "Close")}
                className="icon"
                onClick={() => drawer.current?.close()}
              >
                <LuX size={21} />
              </button>
            </div>
            <nav
              onClick={(e) => {
                if ((e.target as Element).closest("button"))
                  drawer.current?.close();
              }}
            >
              {children}
            </nav>
          </div>
        </dialog>
      </>
    );
  return (
    <nav ref={ref}>
      {children}
      <i aria-hidden />
    </nav>
  );
}
