"use client";
import { DrawContext, useText } from "./context";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { draw, packSize } from "../data/draw";
import type { Film, Config } from "../data/model";
import { Booster } from "./Booster";
import { Card } from "./Card";
import { Mark } from "./Print";
import { hover } from "./hover";
import { series, finishes } from "./tokens";
import "./opening.css";

type Props = { index: number; films: Film[]; config: Config };
export function Opening(props: Props) {
  const t = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);
  return (
    <>
      <button
        className="openPack"
        aria-label={t("Ouvrir ", "Open ") + series[props.index].name}
        onClick={() => {
          setRound(1);
          dialog.current?.showModal();
        }}
      >
        {t("Ouvrir", "Open")} <span>↗</span>
      </button>
      <dialog
        className="opening"
        aria-label={t("Ouverture · ", "Opening · ") + series[props.index].name}
        ref={dialog}
        onClose={() => setRound(0)}
      >
        {round > 0 && (
          <Session
            key={round}
            {...props}
            close={() => dialog.current?.close()}
            replay={() => setRound(round + 1)}
          />
        )}
      </dialog>
    </>
  );
}

function Session({
  index,
  films,
  config,
  close,
  replay,
}: Props & { close: () => void; replay: () => void }) {
  const t = useText(),
    open = useContext(DrawContext);
  const [failed, fail] = useState(false);
  const [cards, setCards] = useState<ReturnType<typeof draw>>([]);
  const [current, show] = useState(-1);
  const [busy, lock] = useState(false);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const s = series[index];
  const sealed = current < 0,
    summary = current === packSize;
  const card = cards[current];
  useEffect(() => {
    let stale = false;
    function reveal() {
      if (stale) return;
      stale = true;
      setReady(true);
      if (cards.length) show(0);
    }
    const images = [...stage.current!.querySelectorAll("img")];
    const timer = setTimeout(() => {
      reveal();
    }, 6500);
    Promise.allSettled(images.map((img) => img.decode())).then(() => {
      if (!stale) {
        clearTimeout(timer);
        reveal();
      }
    });
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [cards]);
  async function advance() {
    if (busy || !ready) return;
    if (summary) return replay();
    lock(current < packSize - 1);
    if (sealed) {
      fail(false);
      try {
        setCards(draw(films, index, await open?.(index)));
      } catch {
        lock(false);
        fail(true);
      }
      return;
    }
    show(current + 1);
  }
  const action = summary
    ? t("Ouvrir un autre booster", "Open another pack")
    : sealed
      ? ready && !busy
        ? t("Ouvrir le booster", "Open pack")
        : t("Préparation…", "Preparing…")
      : current === packSize - 1
        ? t("Voir les 5 cartes", "View all 5 cards")
        : t("Carte suivante", "Next card");
  return (
    <div
      className="session"
      style={{ "--paper": s.base, "--print": s.ink } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" && !summary && !e.repeat) advance();
      }}
    >
      <div className="sessionBar">
        <span>
          <Mark /> Cinétype
        </span>
        <button
          aria-label={t("Fermer l’ouverture", "Close opening")}
          onClick={close}
        >
          ×
        </button>
      </div>
      <div className="sessionHeading">
        <small>
          {t("Série", "Series")} 0{index + 1} ·{" "}
          {summary
            ? t("Tirage complet", "All cards")
            : sealed
              ? t("5 cartes", "5 cards")
              : `${t("Carte", "Card")} 0${current + 1} / 05`}
        </small>
        <h2>{s.name}</h2>
      </div>
      <div className="stage" ref={stage}>
        {summary ? (
          <div className="recap">
            {cards.map((item, i) => (
              <div
                className="object"
                {...hover}
                key={item.index}
                style={{ animationDelay: i * 66 + "ms" }}
              >
                <div className="physical">
                  <Card
                    {...item}
                    large
                    config={config}
                    poster={-1}
                    back={false}
                  />
                </div>
                <small>{finishes[item.finish]}</small>
              </div>
            ))}
          </div>
        ) : (
          <button
            className="reveal"
            aria-label={action + " · " + s.name}
            aria-disabled={busy || !ready}
            onClick={advance}
            data-step={current}
          >
            <div className="pile" aria-hidden={sealed}>
              {cards.map((item, i) => {
                const distance = i - Math.max(current, 0);
                if (distance < -1) return null;
                return (
                  <div
                    key={item.index}
                    className={
                      "layer " +
                      (distance < 0
                        ? "depart"
                        : sealed || distance > 0
                          ? "waiting"
                          : "showing")
                    }
                    aria-hidden={i !== current}
                    style={
                      {
                        "--depth": Math.max(distance, 0),
                        zIndex: packSize - i,
                      } as CSSProperties
                    }
                  >
                    <div
                      className="pivot"
                      onAnimationEnd={(e) => {
                        if (e.target === e.currentTarget && i === current)
                          lock(false);
                      }}
                    >
                      <div className="blind">
                        <Mark />
                        <div className="grain" />
                      </div>
                      <div
                        className="face object"
                        {...(i === current && !busy ? hover : {})}
                      >
                        <div className="physical">
                          <Card
                            {...item}
                            back={false}
                            large
                            config={config}
                            poster={-1}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {(sealed || (current === 0 && busy)) && (
              <div className="sleeve" aria-hidden="true">
                <div className="strip">
                  <Booster index={index} />
                </div>
                <div className="pocket">
                  <Booster index={index} />
                </div>
              </div>
            )}
          </button>
        )}
      </div>
      <div className="sessionFoot">
        <div aria-live="polite">
          {failed && (
            <span role="alert">
              {t(
                "Tirage indisponible. Rechargez la page.",
                "Draw unavailable. Reload the page.",
              )}
            </span>
          )}
          {card && !busy && (
            <div className="filmLabel" key={current}>
              <small>
                {finishes[card.finish]} · {card.film.date.slice(0, 4)}
              </small>
              <b>{card.film.title}</b>
            </div>
          )}
        </div>
        <button
          className="nextCard"
          onClick={advance}
          aria-disabled={busy || !ready}
        >
          {action} <span>→</span>
        </button>
      </div>
    </div>
  );
}
