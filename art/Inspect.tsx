"use client";
import { useRef, useState, type ReactNode } from "react";
export function Inspect({
  label,
  caption,
  render,
  initial = false,
}: {
  label: string;
  caption: string;
  render: (back: boolean, big: boolean) => ReactNode;
  initial?: boolean;
}) {
  const [back, flip] = useState(initial);
  const dialog = useRef<HTMLDialogElement>(null);
  const [big, zoom] = useState(false);
  function turn() {
    flip(!back);
  }
  function surface(large: boolean) {
    return (
      <button
        className="object"
        aria-label={(large ? "Retourner " : "Agrandir ") + label}
        onClick={() => {
          if (large) turn();
          else {
            zoom(true);
            dialog.current?.showModal();
          }
        }}
        onPointerMove={(e) => {
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const el = e.currentTarget,
            r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width,
            y = (e.clientY - r.top) / r.height;
          el.style.setProperty("--x", 100 * x + "%");
          el.style.setProperty("--y", 100 * y + "%");
          el.style.setProperty(
            "--tilt",
            `rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 13}deg)`,
          );
        }}
        onPointerLeave={(e) => e.currentTarget.removeAttribute("style")}
      >
        <div className="physical">
          <div className="turn" key={String(back)}>
            {render(back, large)}
          </div>
        </div>
      </button>
    );
  }
  const toggle = (
    <button className="icon" title={"Retourner " + label} onClick={turn}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M5 11Q5 4 12 4Q19 4 19 11M15 7l4 4 4-4M19 13Q19 20 12 20Q5 20 5 13M1 17l4-4 4 4" />
      </svg>
    </button>
  );
  return (
    <article>
      {surface(false)}
      <div className="caption">
        <div>
          <small>{caption}</small>
          <strong>{label}</strong>
        </div>
        {toggle}
        <button
          className="icon"
          title={"Zoom " + label}
          onClick={() => {
            zoom(true);
            dialog.current?.showModal();
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.7"
          >
            <path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15" />
          </svg>
        </button>
      </div>
      <dialog
        ref={dialog}
        onClose={() => zoom(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {big && (
          <>
            <div className="modalbar">
              <strong>{label}</strong>
              {toggle}
              <button
                className="icon"
                aria-label="Fermer"
                onClick={() => dialog.current?.close()}
              >
                ×
              </button>
            </div>
            {surface(true)}
          </>
        )}
      </dialog>
    </article>
  );
}
