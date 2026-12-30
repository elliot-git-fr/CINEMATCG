"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);
  return (
    <>
      <button
        className="openPack"
        aria-label={"Ouvrir " + series[props.index].name}
        onClick={() => {
          setRound(1);
          dialog.current?.showModal();
        }}
      >
        Ouvrir <span>↗</span>
      </button>
      <dialog
        className="opening"
        aria-label={"Ouverture · " + series[props.index].name}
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
  const [cards] = useState(() => draw(films, index));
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
    const images = [...stage.current!.querySelectorAll("img")];
    const timer = setTimeout(() => {
      if (!stale) setReady(true);
    }, 6500);
    Promise.allSettled(images.map((img) => img.decode())).then(() => {
      if (!stale) {
        clearTimeout(timer);
        setReady(true);
      }
    });
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, []);
  function advance() {
    if (busy || !ready) return;
    if (summary) return replay();
    lock(current < packSize - 1);
    show(current + 1);
  }
  const action = summary
    ? "Ouvrir un autre booster"
    : sealed
      ? ready
        ? "Ouvrir le booster"
        : "Préparation…"
      : current === packSize - 1
        ? "Voir les 5 cartes"
        : "Carte suivante";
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
        <button aria-label="Fermer l’ouverture" onClick={close}>
          ×
        </button>
      </div>
      <div className="sessionHeading">
        <small>
          Série 0{index + 1} ·{" "}
          {summary
            ? "Tirage complet"
            : sealed
              ? "5 cartes"
              : `Carte 0${current + 1} / 05`}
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
