import { useLayoutEffect, useRef, useState } from "react";

// Only gate the first viewport. Scrolling and filters keep their progressive rendering.
export function usePageReady(tab: number, accountReady: boolean) {
  const main = useRef<HTMLElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  useLayoutEffect(() => {
    const root = main.current!;
    let cancelled = false,
      frame = 0;
    setShown(null);
    const reveal = () => {
      if (cancelled) return;
      cancelled = true;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      setShown(tab);
    };
    // Slow external posters or an offline account service must never block navigation.
    const timeout = window.setTimeout(reveal, 2500);
    const sources =
      tab === 7
        ? ["/album.webp", "/scenes.webp"]
        : tab === 1
          ? ["/scenes.webp"]
          : [];
    if (tab === 6) {
      if (root.querySelector(".displayCards .f4 .albumCrop"))
        sources.push("/album.webp");
      if (root.querySelector(".displayCards .card:not(.f4) .albumCrop"))
        sources.push("/scenes.webp");
    }
    const sheets = sources.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });
    const inspect = () => {
      if (cancelled) return;
      const visible = (el: Element) => {
        const rect = el.getBoundingClientRect();
        return (
          rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight
        );
      };
      const pending = [
        ...root.querySelectorAll(
          'img:not(.originalPoster,.albumCrop ~ .progressive),.pack[aria-busy="true"]',
        ),
      ].filter(
        (el) =>
          visible(el) && (!(el instanceof HTMLImageElement) || !el.complete),
      );
      if (pending.length) {
        for (const img of pending)
          if (img instanceof HTMLImageElement && img.loading === "lazy")
            img.loading = "eager";
        frame = requestAnimationFrame(inspect);
        return;
      }
      const images = [
        ...root.querySelectorAll<HTMLImageElement>(
          "img:not(.originalPoster,.albumCrop ~ .progressive)",
        ),
      ].filter(visible);
      Promise.allSettled([
        document.fonts.ready,
        ...(tab === 7 || tab === 6
          ? sheets.map((sheet) => sheet.decode())
          : []),
        ...images.map((img) => img.decode()),
      ]).then(() => {
        if (cancelled) return;
        frame = requestAnimationFrame(() => {
          if (images.some((img) => !img.complete || !img.isConnected))
            inspect();
          else reveal();
        });
      });
    };
    if (accountReady) frame = requestAnimationFrame(inspect);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
  }, [tab, accountReady]);
  return { main, ready: shown === tab };
}
