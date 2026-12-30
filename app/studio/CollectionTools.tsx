import { useRef, useState } from "react";
import { LuInfo, LuX, LuArrowUpRight, LuPlus, LuCheck } from "react-icons/lu";
import { useText } from "../../art/context";
import { present } from "../../art/Inspect";
import { finishes, series } from "../../art/tokens";
import { Card } from "../../art/Card";
import { catalogue, packSize, keyOf } from "../../data/draw";
import { links, type Film, type Config } from "../../data/model";
import type { Account } from "./account";
import { albumPoster, crop } from "./AlbumPoster";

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
      {zoom && (
        <strong>
          {film.title} · {film.date.slice(0, 4)}
        </strong>
      )}
      <div className="movieLine">
        <span>
          {[
            "director" in film && film.director,
            film.runtime && film.runtime + " min",
            film.genres,
          ]
            .filter(Boolean)
            .join("　·　")}
        </span>
        <div>
          {(["Letterboxd", "IMDb", "TMDB"] as const).map((k) => (
            <a target="_blank" rel="noreferrer" key={k} href={urls[k]}>
              {k === "TMDB" ? "TMDb" : k}
              <LuArrowUpRight aria-hidden />
            </a>
          ))}
        </div>
      </div>
      <details>
        <summary>{t("Fiche du film", "Film details")}</summary>
        <p>
          {[
            film.original,
            film.date,
            film.countries,
            film.language.toUpperCase(),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p>{film.overview}</p>
      </details>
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

export function PackInfo({ index, films }: { index: number; films: Film[] }) {
  const t = useText(),
    dialog = useRef<HTMLDialogElement>(null);
  const [visible, show] = useState(false);
  const pool = catalogue(films).filter((row) => row.series === index);
  const percent = (n: number) =>
    (n / pool.length).toLocaleString(t("fr-FR", "en-US"), {
      style: "percent",
      maximumFractionDigits: 2,
    });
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
        className="filmBook toolWindow"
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
            <p>
              {t(
                "Taux provisoires par booster. Cinq films distincts, un par finition.",
                "Provisional odds per pack. Five different films, one per finish.",
              )}
            </p>
            <small>{finishes.join(" · ")}</small>
            <table>
              <thead>
                <tr>
                  <th>Film</th>
                  <th>{t("Toutes finitions", "Any finish")}</th>
                  <th>{t("Par finition", "Per finish")}</th>
                </tr>
              </thead>
              <tbody>
                {pool.map(({ film, index: i }) => (
                  <tr key={film.id}>
                    <td>
                      <small>{String(i + 1).padStart(3, "0")}</small>{" "}
                      {film.title}
                    </td>
                    <td>{percent(packSize)}</td>
                    <td>{percent(1)}</td>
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
}: {
  account: Account;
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
      finishes.map((_, finish) => {
        const key = keyOf({ id: row.film.id, finish });
        return { ...row, finish, key, qty: a.inventory[key]?.qty || 0 };
      }),
    )
    .filter((r) => r.qty);
  const selected = a.showcase.filter((key) => owned.some((r) => r.key === key));
  const title = t("Ma vitrine", "Showcase");
  function edit() {
    warn(false);
    setDraft(selected);
    present(dialog.current);
  }
  async function submit() {
    if (!draft || busy) return;
    save(true);
    try {
      await a.saveShowcase(draft);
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
            const r = owned.find((r) => r.key === selected[i]);
            return (
              <button
                key={i}
                onClick={edit}
                aria-label={
                  r
                    ? r.film.title + " · " + finishes[r.finish]
                    : t("Ajouter une carte", "Add a card") + " " + (i + 1)
                }
              >
                {r ? (
                  <Card
                    {...r}
                    config={config}
                    poster={-1}
                    back={false}
                    large
                    preview={albumPoster(r, "zoom", config)}
                  />
                ) : (
                  <LuPlus size={21} strokeWidth={1.4} />
                )}
              </button>
            );
          })}
        </div>
      )}
      <div className="caseBar">
        <strong>
          {title} <small>{selected.length} / 3</small>
        </strong>
        <button className="under" onClick={edit}>
          {t("Personnaliser", "Customize")} ↗
        </button>
      </div>
      <dialog
        className="filmBook toolWindow"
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
                {title}　<small aria-live="polite">{draft.length} / 3</small>
              </h3>
              <Close
                close={() => {
                  if (!busy) dialog.current?.close();
                }}
              />
            </div>
            <p>
              {owned.length
                ? t(
                    "Sélectionnez jusqu’à trois cartes à afficher sur l’accueil.",
                    "Choose up to three cards to show on your home page.",
                  )
                : t(
                    "Ouvrez un booster pour ajouter vos premières cartes à la vitrine.",
                    "Open a pack to add your first cards to the showcase.",
                  )}
            </p>
            <div className="choices">
              {owned.map((r) => {
                const picked = draft.includes(r.key);
                return (
                  <button
                    key={r.key}
                    disabled={busy || (!picked && draft.length === 3)}
                    aria-pressed={picked}
                    onClick={() =>
                      setDraft(
                        picked
                          ? draft.filter((k) => k !== r.key)
                          : [...draft, r.key],
                      )
                    }
                  >
                    <span>
                      {crop(r) ?? (
                        <img
                          alt=""
                          loading="lazy"
                          src={
                            config.secure_base_url + "w185" + r.film.posters[0]
                          }
                        />
                      )}
                    </span>
                    {r.film.title}
                    <small>{finishes[r.finish]}</small>
                    {picked && (
                      <i>
                        <LuCheck />
                      </i>
                    )}
                  </button>
                );
              })}
            </div>
            {!!owned.length && (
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
    </div>
  );
}
