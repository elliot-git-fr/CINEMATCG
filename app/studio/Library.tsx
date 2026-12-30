import { useState, type CSSProperties } from "react";
import { catalogue, keyOf } from "../../data/draw";
import { series, finishes } from "../../art/tokens";
import { Booster } from "../../art/Booster";
import { Inspect } from "../../art/Inspect";
import { Card } from "../../art/Card";
import type { Film, Config } from "../../data/model";
import type { Account } from "./account";
import { useText } from "../../art/context";

export function Slide({
  items,
  value,
  select,
}: {
  items: string[];
  value: number;
  select: (i: number) => void;
}) {
  return (
    <div
      className="modes"
      style={{ "--n": items.length, "--pos": value } as CSSProperties}
    >
      {items.map((m, i) => (
        <button key={m} aria-pressed={i === value} onClick={() => select(i)}>
          {m}
        </button>
      ))}
    </div>
  );
}
export function Library({
  account: a,
  films,
  config,
  home,
  go,
  filter,
  setFilter,
}: {
  account: Account;
  films: Film[];
  config: Config;
  home: boolean;
  go: (i: number) => void;
  filter: number;
  setFilter: (i: number) => void;
}) {
  const t = useText();
  const [size, resize] = useState(2),
    [page, move] = useState(0),
    [sort, order] = useState(0),
    [ownership, own] = useState(0),
    [q, search] = useState(""),
    [finish, select] = useState(-1);
  const per = [1, 3, 6, 12, 24][size];
  const rows = catalogue(films).flatMap((row) =>
    finishes.map((_, finish) => {
      const key = keyOf({ id: row.film.id, finish });
      return {
        ...row,
        finish,
        key,
        ...(a.inventory[key] || { qty: 0, at: 0 }),
      };
    }),
  );
  const owned = rows.filter((r) => r.qty),
    total = owned.length,
    duplicates = owned.reduce((n, r) => n + r.qty - 1, 0);
  const count = (i: number) => owned.filter((r) => r.series === i).length;
  const stats = (
    <div className="stats">
      <div>
        <small>{t("Films", "Films")}</small>
        <b>
          {new Set(owned.map((r) => r.index)).size} <em>/ 180</em>
        </b>
      </div>
      <div>
        <small>{t("Cartes", "Cards")}</small>
        <b>
          {total} <em>/ {rows.length}</em>
        </b>
      </div>
      <div>
        <small>{t("Doubles", "Duplicates")}</small>
        <b>{duplicates}</b>
      </div>
    </div>
  );
  if (home)
    return (
      <>
        <section className="hero">
          <div>
            <small>
              {t("Collection", "Collection")} &nbsp; / &nbsp; Vol. 01
            </small>
            <h1>
              {a.user
                ? t("Bonjour, ", "Hello, ") + a.user.name
                : t("Ma collection", "My collection")}
            </h1>
            {stats}
            <button className="solid" onClick={() => go(1)}>
              {t("Ouvrir un booster", "Open a pack")}　↗
            </button>
            <button
              className="under"
              onClick={() => {
                setFilter(-1);
                go(7);
              }}
            >
              {t("Voir la collection", "View collection")}
            </button>
          </div>
          <div className="fan" aria-hidden>
            {[3, 1, 0].map((i) => (
              <div key={i}>
                <Booster index={i} />
              </div>
            ))}
          </div>
        </section>
        <div className="sectionTitle">
          <h2>{t("Séries", "Series")}</h2>
          <small>01 — 06</small>
        </div>
        <div className="editions">
          {series.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                setFilter(i);
                go(7);
              }}
            >
              <span style={{ background: s.base }}>
                <img src={"/motif" + i + ".svg"} alt="" />
              </span>
              <small>
                0{i + 1}　·　{count(i)} / 150
              </small>
              <strong>
                {s.name}{" "}
                <i>
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    aria-hidden
                  >
                    <path d="M2 14L14 2M4 2h10v10" />
                  </svg>
                </i>
              </strong>
              <div>
                <div style={{ width: count(i) / 1.5 + "%" }} />
              </div>
            </button>
          ))}
        </div>
        {!a.user && (
          <p className="guest">
            {t(
              "Mode invité · Collection enregistrée sur ce navigateur.",
              "Guest mode · Collection saved in this browser.",
            )}{" "}
            <button className="under" onClick={() => go(8)}>
              {t("Mon profil", "My profile")} ↗
            </button>
          </p>
        )}
      </>
    );
  const norm = (x: string) =>
    x
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const found = rows
    .filter(
      (r) =>
        (filter < 0 || filter === r.series) &&
        (finish < 0 || finish === r.finish) &&
        (!ownership || [true, r.qty > 0, !r.qty, r.qty > 1][ownership]) &&
        norm(
          r.film.title +
            " " +
            r.film.original +
            " " +
            String(r.index + 1).padStart(3, "0"),
        ).includes(norm(q.trim())),
    )
    .sort(
      (a, b) =>
        [
          b.at - a.at || a.finish - b.finish,
          a.index - b.index,
          a.film.title.localeCompare(b.film.title),
          b.film.date.localeCompare(a.film.date),
          b.finish - a.finish,
          b.qty - a.qty,
        ][sort],
    );
  const pages = Math.max(1, Math.ceil(found.length / per)),
    p = Math.min(page, pages - 1);
  function dropdown(
    label: string,
    items: string[],
    value: number,
    update: (n: number) => void,
  ) {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => {
          move(0);
          update(+e.target.value);
        }}
      >
        {items.map((item, i) => (
          <option value={i} key={i}>
            {item}
          </option>
        ))}
      </select>
    );
  }
  const pagination = (
    <div className="pages">
      <button
        disabled={!p}
        aria-label={t("Précédent", "Previous")}
        onClick={() => move(p - 1)}
      >
        ←
      </button>
      <small>
        {p + 1} / {pages}
      </small>
      <button
        disabled={p >= pages - 1}
        aria-label={t("Suivant", "Next")}
        onClick={() => move(p + 1)}
      >
        →
      </button>
    </div>
  );
  return (
    <>
      <div className="libraryHead">
        {stats}
        <Slide
          items={["1", "3", "6", "12", "24"]}
          value={size}
          select={(n) => {
            resize(n);
            move(0);
          }}
        />
      </div>
      <div className="filters">
        <input
          type="search"
          aria-label={t("Recherche", "Search")}
          placeholder={t("Film ou numéro…", "Film or number…")}
          value={q}
          onChange={(e) => {
            move(0);
            search(e.target.value);
          }}
        />
        {dropdown(
          t("Série", "Series"),
          [t("Toutes les séries", "All series"), ...series.map((s) => s.name)],
          filter + 1,
          (n) => setFilter(n - 1),
        )}
        {dropdown(
          t("Rareté", "Rarity"),
          [t("Toutes les raretés", "All rarities"), ...finishes],
          finish + 1,
          (n) => select(n - 1),
        )}
        {dropdown(
          t("Statut", "Status"),
          [
            t("Toutes", "All cards"),
            t("Obtenues", "Collected"),
            t("Manquantes", "Missing"),
            t("Doubles", "Duplicates"),
          ],
          ownership,
          own,
        )}
        {dropdown(
          t("Trier", "Sort"),
          [
            t("Récentes", "Recent"),
            t("Numéro", "Number"),
            t("Titre", "Title"),
            t("Année", "Year"),
            t("Rareté", "Rarity"),
            t("Quantité", "Quantity"),
          ],
          sort,
          order,
        )}
      </div>
      <div className="sectionTitle">
        <small>
          {found.length} {t("cartes", "cards")}
        </small>
        {pagination}
      </div>
      {!found.length ? (
        <p>{t("Aucune carte pour ces critères.", "No matching cards.")}</p>
      ) : (
        <div className={"shelf per" + per}>
          {found.slice(p * per, p * per + per).map((r) => (
            <div className={r.qty ? "collected" : "missingCard"} key={r.key}>
              <Inspect
                label={finishes[r.finish] + (r.qty ? " ×" + r.qty : "")}
                caption={r.film.title}
                render={(back, large) => (
                  <Card
                    {...r}
                    config={config}
                    poster={-1}
                    back={back}
                    large={large || per === 1}
                  />
                )}
              />
              <small>
                {series[r.series].name} ·{" "}
                {r.qty ? t("Obtenue", "Collected") : t("Manquante", "Missing")}
              </small>
            </div>
          ))}
        </div>
      )}
      {pages > 1 && pagination}
    </>
  );
}
