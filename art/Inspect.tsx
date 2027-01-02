"use client";
import { LuMaximize, LuRefreshCw, LuX } from "react-icons/lu";
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useText } from "./context";
import { hover } from "./hover";
export function present(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog.focus({ preventScroll: true });
}
export function Inspect({
  action,
  shopAction,
  onOpenPack,
  info,
  quantity,
  filmTitle,
  thumbnail,
  tilt = false,
  label,
  caption,
  render,
  initial = false,
  booster = false,
}: {
  quantity?: number;
  filmTitle?: string;
  thumbnail?: ReactNode;
  tilt?: boolean;
  action?: ReactNode;
  shopAction?: ReactNode;
  onOpenPack?: () => void;
  info?: ReactNode;
  label: string;
  caption: string;
  render: (back: boolean, big: boolean) => ReactNode;
  initial?: boolean;
  booster?: boolean;
}) {
  const t = useText();
  const accessibleName = filmTitle
    ? [
        filmTitle,
        label,
        quantity ? t("Obtenue", "Collected") : t("Manquante", "Missing"),
      ].join(" · ")
    : label;
  const [back, flip] = useState(initial);
  useEffect(() => flip(initial), [initial]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [big, zoom] = useState(false);
  const [hasBack, prepare] = useState(false);
  useLayoutEffect(() => {
    if (big) present(dialog.current);
  }, [big]);

  function turn() {
    prepare(true);
    flip(!back);
  }
  function surface(large: boolean) {
    const piece = (
      <div className="physical">
        <div className={booster ? "packRotor" : "cardRotor"} data-back={back}>
          {[false, true].map((side) => (
            <div
              key={String(side)}
              className={booster ? "packSide" : "cardSide"}
              aria-hidden={side !== back}
            >
              {(!side || quantity === undefined || hasBack || back || large) &&
                render(side, large)}
            </div>
          ))}
        </div>
      </div>
    );
    if (booster && !large && onOpenPack)
      return (
        <button
          type="button"
          className="object wrapper interactivePack"
          aria-label={t("Ouvrir ", "Open ") + label}
          onClick={onOpenPack}
          {...hover}
        >
          {piece}
        </button>
      );
    if (booster)
      return (
        <div
          className="object wrapper"
          role="img"
          aria-label={accessibleName}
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
          accessibleName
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
  }
  const tile = thumbnail && (
    <button
      className={tilt ? "tile showcaseTilt" : "tile"}
      {...(tilt ? hover : {})}
      onClick={open}
      aria-label={t("Agrandir ", "Enlarge ") + accessibleName}
    >
      {tilt ? <div className="physical">{thumbnail}</div> : thumbnail}
    </button>
  );
  if (tile && !big) return <article>{tile}</article>;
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
      aria-label={t("Retourner ", "Flip ") + accessibleName}
      onClick={turn}
    >
      <LuRefreshCw size={17} strokeWidth={1.7} />
    </button>
  );
  return (
    <article>
      {tile || (
        <>
          {surface(false)}
          <div className="caption">
            <div>
              <small>{caption}</small>
              {heading}
            </div>
            {toggle}
            <button
              className="icon"
              title={"Zoom " + label}
              aria-label={t("Agrandir ", "Enlarge ") + accessibleName}
              onClick={open}
            >
              <LuMaximize size={17} strokeWidth={1.7} />
            </button>
            {shopAction}
            {action}
          </div>
        </>
      )}
      <dialog
        ref={dialog}
        className={info ? "cardZoom" : undefined}
        aria-label={accessibleName}
        onClose={() => zoom(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {big && (
          <>
            <div className="modalbar">
              {heading}
              {shopAction}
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
            {info}
          </>
        )}
      </dialog>
    </article>
  );
}
