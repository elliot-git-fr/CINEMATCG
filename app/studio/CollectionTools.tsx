import { exclusive } from "../../data/contacts";
import { Duo, DuoTile } from "../../art/Duo";
import { useRef, useState, useMemo } from "react";
import { LuInfo, LuX, LuArrowUpRight, LuPlus, LuCheck } from "react-icons/lu";
import { useText } from "../../art/context";
import { Inspect, present } from "../../art/Inspect";
import { finishes, series, collectibleFinishes } from "../../art/tokens";
import { Card } from "../../art/Card";
import { Picker } from "./Picker";
import { Frame } from "../../art/Frame";
import { offers, quote } from "../../data/economy";
import { catalogue, filmOdds, keyOf } from "../../data/draw";
import { links, type Film, type Config } from "../../data/model";
import type { Account } from "./account";
import { albumPoster, crop } from "../../art/AlbumPoster";

export function FilmInfo({
  film,
  zoom = false,
}: {
  film: ReturnType<typeof catalogue>[number]["film"];
  zoom?: boolean;
}) {
  const t = useText(),
    urls = links(film);
  return (
    <section className="movieMeta">
      {zoom && <strong>{film.title}</strong>}
      <div className="movieLine">
        {!zoom && (
          <span>
            {[
              "director" in film && film.director,
              film.runtime && film.runtime + " min",
              film.genres,
            ]
              .filter(Boolean)
              .join("　·　")}
          </span>
        )}
        <div>
          {(["Letterboxd", "IMDb", "TMDB"] as const).map((k) => (
            <a target="_blank" rel="noreferrer" key={k} href={urls[k]}>
              {k === "TMDB" ? "TMDb" : k}
              <LuArrowUpRight aria-hidden />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Close({ close }: { close: () => void }) {
  const t = useText();
  return (
    <button
      className="icon"
      type="button"
      aria-label={t("Fermer", "Close")}
      onClick={close}
    >
      <LuX size={20} strokeWidth={1.65} />
    </button>
  );
}

export function PackInfo({
  index,
  films,
  a,
}: {
  index: number;
  films: Film[];
  a: Account;
}) {
  const t = useText(),
    dialog = useRef<HTMLDialogElement>(null);
  const [visible, show] = useState(false);
  const pool = catalogue(films).filter((row) => row.series === index);
  const [tier, pick] = useState(0);
  const offer = offers[index];
  const percent = (p: number) =>
    p.toLocaleString(t("fr-FR", "en-US"), {
      style: "percent",
      maximumFractionDigits: 3,
    });
  const odds = useMemo(
    () => (visible ? filmOdds(index) : new Map<number, number[]>()),
    [visible, index],
  );
  const title = t("Contenu du booster", "Pack contents");
  return (
    <>
      <button
        className="icon"
        title={title}
        aria-label={title + " · " + series[index].name}
        onClick={() => {
          show(true);
          present(dialog.current);
        }}
      >
        <LuInfo size={18} strokeWidth={1.7} />
      </button>
      <dialog
        className="toolWindow"
        ref={dialog}
        aria-label={title}
        onClose={() => show(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {visible && (
          <section>
            <div className="bookTop">
              <small>
                {title}　/　{pool.length} films
              </small>
              <Close close={() => dialog.current?.close()} />
            </div>
            <h2>{series[index].name}</h2>
            <div className="offerLine">
              <Frame amount={offer.price} /> {t("par booster", "per pack")} ·{" "}
              {quote(a.wallet, index, 1).available}{" "}
              {t("disponibles", "available")}
            </div>
            <p>
              {t(
                "Cinq films distincts. Sélectionnez une rareté pour voir les chances par booster.",
                "Five distinct films. Choose a rarity to see odds per pack.",
              )}
            </p>
            <small>{t("Rareté par carte", "Rarity per card")}</small>
            <div className="rateTabs">
              {finishes.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={tier === i}
                  onClick={() => pick(i)}
                >
                  {name}
                  <b>{offer.rates[i]} %</b>
                </button>
              ))}
            </div>
            <table>
              <thead>
                <tr>
                  <th>Film</th>
                  <th>{t("Toutes finitions", "Any finish")}</th>
                  <th>{finishes[tier]}</th>
                </tr>
              </thead>
              <tbody>
                {pool.map(({ film, index: i }) => (
                  <tr key={film.id}>
                    <td>
                      <small>{String(i + 1).padStart(3, "0")}</small>{" "}
                      {film.title}
                    </td>
                    <td>
                      {percent(
                        odds.get(film.id)!.reduce((sum, p) => sum + p, 0),
                      )}
                    </td>
                    <td>
                      {odds.get(film.id)![tier]
                        ? percent(odds.get(film.id)![tier])
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </dialog>
    </>
  );
}

export function Showcase({
  account: a,
  films,
  config,
  home = false,
  readonly = false,
}: {
  account: Pick<Account, "inventory" | "showcase"> &
    Partial<Pick<Account, "saveShowcase">>;
  readonly?: boolean;
  films: Film[];
  config: Config;
  home?: boolean;
}) {
  const t = useText(),
    dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<string[] | null>(null),
    [busy, save] = useState(false),
    [error, warn] = useState(false);
  const owned = catalogue(films)
    .flatMap((row) =>
      collectibleFinishes.map((_, finish) => {
        const key = keyOf({ id: row.film.id, finish });
        return { ...row, finish, key, qty: a.inventory[key]?.qty || 0 };
      }),
    )
    .filter((r) => r.qty);
  const [pack, filter] = useState(0),
    [rarity, select] = useState(0);
  const shown = owned.filter(
    (r) =>
      (!pack || r.series === pack - 1) && (!rarity || r.finish === rarity - 1),
  );
  const duo = !!a.inventory[exclusive]?.qty;
  const hasCards = duo || owned.length > 0;
  // Empty strings preserve the chosen slot. Trim trailing blanks for older clients.
  const selected = a.showcase.map((key) =>
    (duo && key === exclusive) || owned.some((r) => r.key === key) ? key : "",
  );
  const target = useRef(-1);
  const title = t("Ma vitrine", "Showcase");
  function toggle(key: string) {
    if (!draft) return;
    const next = Array.from({ length: 3 }, (_, i) => draft[i] || "");
    const existing = next.indexOf(key);
    if (existing >= 0) next[existing] = "";
    else {
      const slot =
        target.current >= 0 && !next[target.current]
          ? target.current
          : next.indexOf("");
      if (slot < 0) return;
      next[slot] = key;
    }
    while (next.at(-1) === "") next.pop();
    setDraft(next);
  }
  function edit(slot = -1) {
    target.current = slot;
    warn(false);
    filter(0);
    select(0);
    setDraft(selected);
    present(dialog.current);
  }
  async function submit() {
    if (!draft || busy) return;
    save(true);
    try {
      await a.saveShowcase!(draft);
      dialog.current?.close();
    } catch {
      warn(true);
    } finally {
      save(false);
    }
  }
  return (
    <div className={home ? "displayCase" : "profileCase"}>
      {home && (
        <div className="displayCards">
          {Array.from({ length: 3 }, (_, i) => {
            if (selected[i] === exclusive) return <DuoTile key={exclusive} />;
            const r = owned.find((r) => r.key === selected[i]);
            if (!r)
              return readonly ? (
                <span className="emptySlot" key={i} aria-hidden />
              ) : (
                <button
                  type="button"
                  className="emptySlot"
                  key={i}
                  aria-label={
                    t(
                      "Ajouter une carte à l’emplacement ",
                      "Add a card in slot ",
                    ) +
                    (i + 1)
                  }
                  onClick={() => edit(i)}
                >
                  <LuPlus aria-hidden size={21} strokeWidth={1.4} />
                </button>
              );
            const render = (back: boolean) => (
              <Card
                {...r}
                config={config}
                poster={-1}
                back={back}
                large
                preview={back ? undefined : albumPoster(r, "zoom", config)}
              />
            );
            return (
              <Inspect
                key={r.key}
                quantity={readonly ? undefined : r.qty}
                filmTitle={readonly ? undefined : r.film.title}
                label={
                  readonly
                    ? r.film.title + " · " + collectibleFinishes[r.finish]
                    : collectibleFinishes[r.finish]
                }
                caption={r.film.title}
                tilt
                thumbnail={render(false)}
                render={render}
                info={<FilmInfo film={r.film} zoom />}
              />
            );
          })}
        </div>
      )}
      {!readonly && (
        <>
          <div className="caseBar">
            {!home && (
              <strong>
                {title} <small>{selected.filter(Boolean).length} / 3</small>
              </strong>
            )}
            <button className="under" onClick={() => edit()}>
              {t("Personnaliser", "Customize")} ↗
            </button>
          </div>
          <dialog
            className="toolWindow showcaseWindow"
            aria-label={title}
            ref={dialog}
            onClose={() => setDraft(null)}
            onClick={(e) => {
              if (e.target === dialog.current && !busy) dialog.current.close();
            }}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            {draft && (
              <section>
                <div className="bookTop">
                  <h3>
                    {title}　
                    <small aria-live="polite">
                      {draft.filter(Boolean).length} / 3
                    </small>
                  </h3>
                  <Close
                    close={() => {
                      if (!busy) dialog.current?.close();
                    }}
                  />
                </div>
                {hasCards ? (
                  <>
                    <div className="caseFilters">
                      <Picker
                        label="Booster"
                        items={[
                          t("Tous les boosters", "All packs"),
                          ...series.map((s) => s.name),
                        ]}
                        value={pack}
                        change={filter}
                      />
                      <Picker
                        label={t("Rareté", "Rarity")}
                        items={[
                          t("Toutes les raretés", "All rarities"),
                          ...collectibleFinishes,
                        ]}
                        value={rarity}
                        change={select}
                      />
                    </div>
                    <div className="pinned">
                      {draft.map((key) => {
                        if (key === exclusive)
                          return (
                            <button
                              key={key}
                              disabled={busy}
                              onClick={() => toggle(key)}
                            >
                              Duo <LuX />
                            </button>
                          );
                        const r = owned.find((r) => r.key === key);
                        return (
                          r && (
                            <button
                              key={key}
                              disabled={busy}
                              aria-label={
                                t("Retirer ", "Remove ") +
                                r.film.title +
                                " · " +
                                collectibleFinishes[r.finish]
                              }
                              onClick={() => toggle(key)}
                            >
                              <span>
                                {r.film.title} · {collectibleFinishes[r.finish]}
                              </span>
                              <LuX aria-hidden />
                            </button>
                          )
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p>
                    {t(
                      "Ouvrez un booster pour ajouter vos premières cartes.",
                      "Open a pack to add your first cards.",
                    )}
                  </p>
                )}
                <div className="caseScroll" key={pack + "-" + rarity}>
                  {hasCards && !shown.length && !(duo && !pack && !rarity) && (
                    <p>
                      {t(
                        "Aucune carte pour ces filtres.",
                        "No matching cards.",
                      )}
                    </p>
                  )}
                  <div className="caseGrid">
                    {duo && !pack && !rarity && (
                      <button
                        disabled={
                          busy ||
                          (!draft.includes(exclusive) &&
                            draft.filter(Boolean).length === 3)
                        }
                        aria-pressed={draft.includes(exclusive)}
                        onClick={() => toggle(exclusive)}
                      >
                        <span>
                          <Duo />
                        </span>
                        Duo<small>HS / 001</small>
                        {draft.includes(exclusive) && (
                          <i>
                            <LuCheck />
                          </i>
                        )}
                      </button>
                    )}
                    {shown.map((r) => {
                      const picked = draft.includes(r.key);
                      return (
                        <button
                          key={r.key}
                          disabled={
                            busy ||
                            (!picked && draft.filter(Boolean).length === 3)
                          }
                          aria-pressed={picked}
                          onClick={() => toggle(r.key)}
                        >
                          <span>
                            {crop(r) ?? (
                              <img
                                alt=""
                                loading="lazy"
                                src={
                                  config.secure_base_url +
                                  "w185" +
                                  r.film.posters[0]
                                }
                              />
                            )}
                          </span>
                          {r.film.title}
                          <small>{collectibleFinishes[r.finish]}</small>
                          {picked && (
                            <i>
                              <LuCheck />
                            </i>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {hasCards && (
                  <footer>
                    {error && (
                      <span role="alert">
                        {t("Enregistrement impossible.", "Unable to save.")}
                      </span>
                    )}
                    <button disabled={busy} className="solid" onClick={submit}>
                      {t("Enregistrer", "Save")}
                    </button>
                  </footer>
                )}
              </section>
            )}
          </dialog>
        </>
      )}
    </div>
  );
}
