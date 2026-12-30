"use client";
import { LuMaximize, LuRefreshCw, LuX } from "react-icons/lu";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useText } from "./context";
import { hover } from "./hover";
export function Inspect({
  action,
  quantity,
  label,
  caption,
  render,
  initial = false,
  booster = false,
}: {
  quantity?: number;
  action?: ReactNode;
  label: string;
  caption: string;
  render: (back: boolean, big: boolean) => ReactNode;
  initial?: boolean;
  booster?: boolean;
}) {
  const t = useText();
  const [back, flip] = useState(initial);
  useEffect(() => flip(initial), [initial]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [big, zoom] = useState(false);
  const [turned, setTurned] = useState(false);
  function turn() {
    setTurned(true);
    flip(!back);
  }
  function surface(large: boolean) {
    const piece = (
      <div className="physical">
        {booster ? (
          <div className="packRotor" data-back={back}>
            {[false, true].map((side) => (
              <div
                key={String(side)}
                className="packSide"
                aria-hidden={side !== back}
              >
                {render(side, large)}
              </div>
            ))}
          </div>
        ) : (
          <div className={turned ? "turn flip" : "turn"} key={String(back)}>
            {render(back, large)}
          </div>
        )}
      </div>
    );
    if (booster)
      return (
        <div
          className="object wrapper"
          role="img"
          aria-label={label}
          {...hover}
        >
          {piece}
        </div>
      );
    return (
      <button
        className="object"
        aria-label={
          (large ? t("Retourner ", "Flip ") : t("Agrandir ", "Enlarge ")) +
          label
        }
        onClick={large ? turn : open}
        {...hover}
      >
        {piece}
      </button>
    );
  }
  function open() {
    zoom(true);
    dialog.current?.showModal();
  }
  const heading = (
    <strong>
      {label}
      {!!quantity && (
        <span
          className="copies"
          aria-label={
            quantity +
            (quantity === 1
              ? t(" exemplaire", " copy")
              : t(" exemplaires", " copies"))
          }
        >
          ×{quantity}
        </span>
      )}
    </strong>
  );
  const toggle = (
    <button
      className="icon"
      title={t("Retourner ", "Flip ") + label}
      onClick={turn}
    >
      <LuRefreshCw size={17} strokeWidth={1.7} />
    </button>
  );
  return (
    <article>
      {surface(false)}
      <div className="caption">
        <div>
          <small>{caption}</small>
          {heading}
        </div>
        {toggle}
        <button className="icon" title={"Zoom " + label} onClick={open}>
          <LuMaximize size={17} strokeWidth={1.7} />
        </button>
      </div>
      {action}
      <dialog
        ref={dialog}
        aria-label={label}
        onClose={() => zoom(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {big && (
          <>
            <div className="modalbar">
              {heading}
              {toggle}
              <button
                className="icon"
                aria-label={t("Fermer", "Close")}
                onClick={() => dialog.current?.close()}
              >
                <LuX size={21} strokeWidth={1.65} />
              </button>
            </div>
            {surface(true)}
          </>
        )}
      </dialog>
    </article>
  );
}
