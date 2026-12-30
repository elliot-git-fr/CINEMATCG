"use client";
import { DrawContext, useText } from "./context";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flipSound, unlockSound } from "./flipSound";
import { draw, packSize, packCounts, batch } from "../data/draw";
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
  const [count, choose] = useState(1);
  const [sound, setSound] = useState(
    () => localStorage.getItem("ct.sound") !== "off",
  );
  const [quick, instant] = useState(false);
  const total = count * packSize;
  const [failed, fail] = useState(false);
  const [cards, setCards] = useState<ReturnType<typeof draw>>([]);
  const [current, show] = useState(-1);
  const [busy, lock] = useState(false);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const s = series[index];
  const sealed = current < 0,
    summary = current === total;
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
  async function advance(all = false) {
    if (busy || !ready) return;
    if (summary) return replay();
    if (sound) unlockSound();
    if (all && !sealed) {
      if (sound) flipSound();
      show(total);
      return;
    }
    lock(current < total - 1);
    if (sealed) {
      instant(all);
      fail(false);
      try {
        setCards(
          draw(
            films,
            index,
            open ? await open(index, count) : batch(index, count),
          ),
        );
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
        ? count === 1
          ? t("Ouvrir le booster", "Open pack")
          : t("Ouvrir les " + count + " boosters", "Open " + count + " packs")
        : t("Préparation…", "Preparing…")
      : current === total - 1
        ? t("Voir les " + total + " cartes", "View all " + total + " cards")
        : t("Carte suivante", "Next card");
  return (
    <div
      className={
        "session" + (summary ? " finished" : "") + (quick ? " quick" : "")
      }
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
          className="audioToggle"
          aria-pressed={sound}
          aria-label={t("Son des cartes", "Card sound")}
          onClick={() => {
            if (!sound) unlockSound();
            localStorage.setItem("ct.sound", sound ? "off" : "on");
            setSound(!sound);
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9h4l5-4v14l-5-4H3Z" />
            {sound ? (
              <path d="M16 8q4 4 0 8M19 5q7 7 0 14" />
            ) : (
              <path d="m16 10 5 5m0-5-5 5" />
            )}
          </svg>
        </button>
        <button
          aria-label={t("Fermer l’ouverture", "Close opening")}
          onClick={close}
        >
          ×
        </button>
      </div>
      <div className="sessionHeading">
        <small>
          {summary || sealed
            ? total +
              t(" cartes", " cards") +
              (summary ? " · " + t("Tirage complet", "All cards") : "")
            : count > 1
              ? "Booster " +
                (Math.floor(current / packSize) + 1) +
                " / " +
                count +
                " · " +
                ((current % packSize) + 1) +
                " / 5"
              : t("Carte ", "Card ") + (current + 1) + " / 5"}
        </small>
        <h2>{s.name}</h2>
      </div>
      <div className="stage" ref={stage}>
        {summary ? (
          <div
            className="recap"
            tabIndex={0}
            aria-label={t("Tirage complet", "All cards")}
          >
            {Array.from({ length: count }, (_, n) => (
              <section className="recapPack" key={n}>
                {count > 1 && (
                  <small>
                    Booster {String(n + 1).padStart(2, "0")} / {count}
                  </small>
                )}
                <div className="recapRow">
                  {cards
                    .slice(n * packSize, (n + 1) * packSize)
                    .map((item, i) => (
                      <div
                        className={"object rarity" + item.finish}
                        {...hover}
                        key={i}
                        style={{ animationDelay: i * 52 + "ms" }}
                      >
                        <div className="physical">
                          <Card
                            {...item}
                            config={config}
                            poster={-1}
                            back={false}
                          />
                        </div>
                        <small>{finishes[item.finish]}</small>
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <button
            className="reveal"
            aria-label={action + " · " + s.name}
            aria-disabled={busy || !ready}
            onClick={() => advance()}
            data-step={current}
          >
            <div className="pile" aria-hidden={sealed}>
              {cards.map((item, i) => {
                const distance = i - Math.max(current, 0);
                if (distance < -1 || distance >= packSize) return null;
                return (
                  <div
                    key={i}
                    className={
                      "layer rarity" +
                      item.finish +
                      " " +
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
                        zIndex: total - i,
                      } as CSSProperties
                    }
                  >
                    <div
                      className="pivot"
                      onAnimationStart={(e) => {
                        if (
                          e.target === e.currentTarget &&
                          i === current &&
                          sound &&
                          !quick
                        )
                          flipSound();
                      }}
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
                <div
                  className="pocket"
                  onAnimationEnd={(e) => {
                    if (
                      e.target === e.currentTarget &&
                      quick &&
                      current === 0
                    ) {
                      if (sound) flipSound();
                      lock(false);
                      show(total);
                    }
                  }}
                >
                  <Booster index={index} />
                </div>
              </div>
            )}
          </button>
        )}
      </div>
      <div className="sessionFoot">
        <div aria-live="polite">
          {sealed && !failed && (
            <div
              className="batchPicker"
              role="group"
              aria-label={t("Nombre de boosters", "Pack count")}
            >
              {packCounts.map((n) => (
                <button
                  key={n}
                  disabled={busy}
                  aria-pressed={count === n}
                  onClick={() => choose(n)}
                >
                  {n} {n === 1 ? "booster" : "boosters"}
                </button>
              ))}
            </div>
          )}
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
        <div className="actions">
          <button
            className="nextCard"
            onClick={() => advance()}
            aria-disabled={busy || !ready}
          >
            {action} <span>→</span>
          </button>
          {!summary && current !== total - 1 && (
            <button
              className="allCards"
              disabled={busy || !ready}
              onClick={() => advance(true)}
            >
              {sealed
                ? t("Tout ouvrir", "Open all")
                : t("Tout révéler", "Reveal all")}
            </button>
          )}
          {summary && (
            <button className="allCards" onClick={close}>
              {t("Terminer", "Done")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
