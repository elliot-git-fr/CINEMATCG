"use client";
import { Frame } from "./Frame";
import { quote, today } from "../data/economy";
import { DrawContext, useText } from "./context";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { LuX, LuArrowRight, LuCheck } from "react-icons/lu";
import { flipSound, unlockSound, silence, tear, shimmer } from "./flipSound";
import {
  draw,
  packSize,
  packCounts,
  batch,
  catalogue,
  keyOf,
} from "../data/draw";
import type { Film, Config } from "../data/model";
import { Booster } from "./Booster";
import { albumPoster } from "./AlbumPoster";
import { Card } from "./Card";
import { Loader } from "./Loader";
import { Mark } from "./Print";
import { hover } from "./hover";
import { DisplayBox } from "./DisplayBox";
import {
  displaySize,
  displayQuote,
  editions,
  bonusTier,
} from "../data/display";

import { series, collectibleFinishes as finishes } from "./tokens";
import "./opening.css";

type Props = {
  display?: boolean;
  index: number;
  films: Film[];
  config: Config;
};
export function Opening({
  trigger,
  autoOpen,
  ...props
}: Props & {
  autoOpen?: boolean;
  trigger: (open: () => void) => React.ReactNode;
}) {
  const t = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (autoOpen) {
      setRound(1);
      dialog.current?.showModal();
    }
  }, [autoOpen]);
  return (
    <>
      {trigger(() => {
        setRound(1);
        dialog.current?.showModal();
      })}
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
  display = false,
}: Props & { close: () => void; replay: () => void }) {
  const t = useText(),
    game = useContext(DrawContext);
  const [count, choose] = useState(display ? displaySize : 1);
  const [sound, setSound] = useState(
    () => localStorage.getItem("ct.sound") !== "off",
  );
  useEffect(() => silence, []);
  const wallet = game?.wallet ?? today();
  const { free, cost, missing } = display
    ? displayQuote(index, wallet.balance)
    : quote(wallet, index, count);
  const total = count * packSize + Number(display);
  const packLabel = (n: number) => n + (n === 1 ? " booster" : " boosters");
  const [failed, fail] = useState(false);
  const [cards, setCards] = useState<ReturnType<typeof draw>>([]);
  const [current, show] = useState(-1);
  const [busy, lock] = useState(false);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    // Start while choosing the pack count, before the draw is known.
    sheets.current = ["/scenes.webp", "/album.webp"].map((src) => {
      const preview = new Image();
      preview.fetchPriority = "high";
      preview.src = src;
      void preview.decode().catch(() => {});
      return preview;
    });
  }, []);
  const s = series[index];
  const sealed = current < 0,
    summary = current === total;
  const blocked = sealed && !busy && !!missing;
  const card = cards[current];
  const bonusOwned = (id: number) =>
    !!game?.inventory[keyOf({ id, finish: bonusTier })]?.qty;
  const complete = display && editions[index].every(bonusOwned);
  const wait =
    current === 0
      ? 820
      : ([160, 160, 260, 720, 1050, 1200][card?.finish] ?? 160);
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
    // The atlas covers the entire batch, including a direct jump to the recap.
    const local = () =>
      Promise.allSettled(
        images
          .filter((img) => !img.classList.contains("originalPoster"))
          .map((img) => img.decode()),
      );
    const prepared =
      cards.length && sheets.current.length
        ? Promise.all(
            sheets.current
              .filter((_, i) => cards.some((c) => Number(c.finish === 4) === i))
              .map((img) => img.decode()),
          ).catch(local)
        : local();
    prepared.then(() => {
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
    if (busy || !ready || blocked) return;
    if (failed) {
      fail(false);
      return;
    }
    if (summary) return replay();
    if (sound) unlockSound();
    if (all && !sealed) {
      if (sound) flipSound();
      show(total);
      return;
    }
    lock(current < total - 1);
    if (sealed) {
      fail(false);
      try {
        if (display && !game) throw Error("wallet");
        const pieces = game
          ? await game.open(index, count, display)
          : batch(index, count);
        if (display && sound) tear();
        setCards(draw(films, index, pieces));
      } catch {
        lock(false);
        fail(true);
      }
      return;
    }
    show(current + 1);
  }
  const action = summary
    ? display
      ? t("Autre display", "Another display")
      : t("Ouvrir un autre booster", "Open another pack")
    : sealed
      ? display
        ? t("Acheter et ouvrir", "Buy and open")
        : t("Ouvrir", "Open")
      : current === total - 1
        ? t("Voir les " + total + " cartes", "View all " + total + " cards")
        : t("Carte suivante", "Next card");
  return (
    <div
      className={"session" + (summary ? " finished" : sealed ? " pricing" : "")}
      style={
        {
          "--wait": wait + "ms",
          "--paper": s.base,
          "--print": s.ink,
        } as CSSProperties
      }
      onKeyDown={(e) => {
        if (
          e.key === "ArrowRight" &&
          !summary &&
          !e.repeat &&
          !(display && sealed)
        )
          advance();
      }}
    >
      {card?.finish >= 3 && (
        <div
          key={current}
          aria-hidden="true"
          className={"aurora rarity" + card.finish}
          onAnimationStart={(e) => {
            if (e.target === e.currentTarget && sound) shimmer(wait);
          }}
        >
          <svg viewBox="-400 -400 800 800" fill="none" stroke="currentColor">
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse
                key={i}
                rx={285 + 8 * i}
                ry={card.finish === 3 ? 150 + 9 * i : 285 + 8 * i}
                transform={"rotate(" + (-30 + 2 * i) + ")"}
                opacity={0.55 - i * 0.05}
              />
            ))}
            {Array.from({ length: 26 }, (_, i) => {
              const angle = i * 2.4,
                r = 238 + i * 6;
              return (
                <path
                  key={i}
                  d="M0 -12 Q1 -1 8 0 Q1 1 0 12 Q-1 1 -8 0 Q-1 -1 0 -12"
                  fill="currentColor"
                  transform={`translate(${Math.cos(angle) * r} ${Math.sin(angle) * r}) scale(${0.25 + (i % 4) * 0.19})`}
                  style={{ animationDelay: (i % 7) * 85 + "ms" }}
                />
              );
            })}
          </svg>
        </div>
      )}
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
            else silence();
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
          <LuX size={21} strokeWidth={1.65} />
        </button>
      </div>
      <div className="sessionHeading">
        <small>
          {summary || sealed
            ? total +
              t(" cartes", " cards") +
              (summary ? " · " + t("Tirage complet", "All cards") : "")
            : display && current === total - 1
              ? t("Exclusive · Display", "Display exclusive")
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
            {display && (
              <section className="recapPack dxBonus">
                <small>{t("Exclusive · Display", "Display exclusive")}</small>
                <div className="object" {...hover}>
                  <div className="physical">
                    <Card
                      {...cards[total - 1]}
                      config={config}
                      poster={-1}
                      back={false}
                      preview={albumPoster(
                        { ...cards[total - 1], qty: 1 },
                        "book",
                        config,
                      )}
                    />
                  </div>
                </div>
                <b>{cards[total - 1].film.title}</b>
              </section>
            )}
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
                            preview={albumPoster(
                              { ...item, qty: 1 },
                              n === 0 ? "book" : "reading",
                              config,
                            )}
                          />
                        </div>
                        <small>{finishes[item.finish]}</small>
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </div>
        ) : display && sealed ? (
          <div className="dxCheckout">
            <DisplayBox index={index} />
            <div>
              <strong>
                {displaySize} boosters ·{" "}
                {t("1 exclusive garantie", "1 guaranteed exclusive")}
              </strong>
              <p>
                {t(
                  complete
                    ? "Les quatre exclusives sont réunies. Chacune a 25 % de chances de revenir."
                    : "Tirage au sort parmi les exclusives qui te manquent. Aucun doublon avant de réunir les quatre.",
                  complete
                    ? "You own all four exclusives. Each has a 25% chance of dropping again."
                    : "Drawn from the exclusives you’re missing. No repeats until you have all four.",
                )}
              </p>
              <div className="dxTitles">
                {catalogue(films)
                  .filter((r) => editions[index].includes(r.film.id))
                  .map((r) => (
                    <span
                      key={r.index}
                      data-owned={bonusOwned(r.film.id) || undefined}
                    >
                      {bonusOwned(r.film.id) && (
                        <LuCheck aria-label={t("Obtenue", "Owned")} size={14} />
                      )}{" "}
                      {r.film.title}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <button
            className="reveal"
            aria-label={action + " · " + s.name}
            aria-disabled={busy || !ready || blocked}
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
                          sound
                        )
                          flipSound(item.finish);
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
                            preview={albumPoster(
                              { ...item, qty: 1 },
                              i === current ? "zoom" : "book",
                              config,
                            )}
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
            {!display && (sealed || (current === 0 && busy)) && (
              <div className="sleeve" aria-hidden="true">
                <div
                  className="strip"
                  onAnimationStart={(e) => {
                    if (sound && e.animationName === "rip") tear();
                  }}
                >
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
          {sealed && !busy && !failed && (
            <div className="bill">
              <span>
                {blocked ? (
                  t(
                    "Il manque " + missing + " Frames",
                    missing + " Frames short",
                  )
                ) : (
                  <>
                    {t("Solde", "Balance")} <Frame amount={wallet.balance} />
                  </>
                )}
              </span>
              <span>
                {free > 0 && (
                  <>
                    {free} {t(free === 1 ? "offert" : "offerts", "free")}
                    {cost > 0 ? " + " : ""}
                  </>
                )}
                {cost > 0 && <Frame amount={cost} />}
              </span>
            </div>
          )}
          {failed && (
            <div className="bill" role="alert">
              {t(
                "Tirage indisponible. Vérifiez le solde.",
                "Draw unavailable. Check your balance.",
              )}
            </div>
          )}
          {sealed && display && (
            <small>
              {t(
                "−20 % · Boosters gratuits conservés",
                "20% off · Free packs unaffected",
              )}
            </small>
          )}
          {sealed && !display && (
            <div
              className="batchPicker modes"
              style={
                {
                  "--n": packCounts.length,
                  "--pos": packCounts.indexOf(count),
                } as CSSProperties
              }
              role="group"
              aria-label={t("Nombre de boosters", "Pack count")}
            >
              {packCounts.map((n) => (
                <button
                  key={n}
                  disabled={busy}
                  data-expensive={!!quote(wallet, index, n).missing}
                  title={quote(wallet, index, n).cost + " Frames"}
                  aria-pressed={count === n}
                  onClick={() => {
                    fail(false);
                    choose(n);
                  }}
                >
                  {packLabel(n)}
                </button>
              ))}
              <span className="batchInk" aria-hidden="true">
                {packCounts.map((n) => (
                  <span key={n}>{packLabel(n)}</span>
                ))}
              </span>
            </div>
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
            aria-disabled={busy || !ready || blocked}
          >
            {sealed && (busy || !ready) && <Loader inline />}
            {action}{" "}
            <span>
              <LuArrowRight size={17} />
            </span>
          </button>
          {!sealed && !summary && current !== total - 1 && (
            <button
              className="allCards"
              disabled={busy || !ready}
              onClick={() => advance(true)}
            >
              {t("Tout révéler", "Reveal all")}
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
