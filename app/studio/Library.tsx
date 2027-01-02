import { collectionStats } from "../../data/missions";
import { Frame } from "../../art/Frame";
import { Balance, Recycle } from "./Wallet";
import { albumPoster, crop, usePosterIntent } from "../../art/AlbumPoster";
import { Picker } from "./Picker";
import { hover } from "../../art/hover";
import {
  memo,
  useMemo,
  useRef,
  useImperativeHandle,
  type Ref,
  useLayoutEffect,
  useState,
  useEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import { catalogue, keyOf, eligible } from "../../data/draw";
import { series, collectibleFinishes as finishes } from "../../art/tokens";

import { editions, bonusTier } from "../../data/display";
import type { ShopTarget } from "./Store";
import { LuShoppingBag, LuX } from "react-icons/lu";
import { exclusive } from "../../data/contacts";
import { DuoTile } from "../../art/Duo";
import { FilmInfo, Showcase } from "./CollectionTools";
import { Inspect, present } from "../../art/Inspect";
import { Card } from "../../art/Card";
import type { Film, Config } from "../../data/model";
import type { Account } from "./account";
import { useText } from "../../art/context";

export function Slide({
  items,
  alertAt,
  value,
  select,
}: {
  items: string[];
  alertAt?: number;
  value: number;
  select: (i: number) => void;
}) {
  const t = useText();
  return (
    <div
      className="modes"
      style={{ "--n": items.length, "--pos": value } as CSSProperties}
    >
      {items.map((m, i) => (
        <button
          key={m}
          data-notice={alertAt === i || undefined}
          aria-description={
            alertAt === i ? t("Nouvelles activités", "New activity") : undefined
          }
          aria-pressed={i === value}
          onClick={() => select(i)}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
const densities = [1, 3, 6, 12, 24];
type RenderRange = (start: number, end: number) => ReactNode;
// Preserve already rendered cards when extending the wall.
const Block = memo(function Block({
  start,
  step,
  render,
}: {
  start: number;
  step: number;
  render: RenderRange;
}) {
  return <>{render(start, start + step)}</>;
});
// Extend the current grid before the last visible rows enter the viewport.
function Continuous({
  columns,
  album,
  total,
  render,
}: {
  columns: number;
  album: boolean;
  total: number;
  render: RenderRange;
}) {
  const increment = columns === 1 ? 3 : columns === 6 ? 12 : columns * 6;
  const [limit, extend] = useState(increment);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = end.current;
    if (!target || limit >= total) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) extend(limit + increment);
      },
      { rootMargin: columns === 6 ? "220px 0px" : "850px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [limit, total, increment, columns]);
  return (
    <>
      <div
        className={"shelf stream per" + columns + (album ? " album" : "")}
        style={{ "--columns": columns } as CSSProperties}
      >
        {Array.from({ length: Math.ceil(limit / increment) }, (_, i) => (
          <Block
            key={i}
            start={i * increment}
            step={increment}
            render={render}
          />
        ))}
      </div>
      {limit < total && <div className="loadEdge" ref={end} aria-hidden />}
    </>
  );
}
export function Library({
  account: a,
  visitStore,
  films,
  config,
  home,
  go,
  filter,
  setFilter,
}: {
  account: Account;
  visitStore: (target: ShopTarget) => void;
  films: Film[];
  config: Config;
  home: boolean;
  go: (i: number) => void;
  filter: number;
  setFilter: (i: number) => void;
}) {
  const t = useText();
  const [size, resize] = useState(2),
    [width, setWidth] = useState(0),
    [sort, order] = useState(0),
    [ownership, own] = useState(0),
    [q, search] = useState(""),
    [finish, select] = useState(-1);
  const [view, setView] = useState(0);
  const book = useRef<BookHandle>(null);
  const intent = usePosterIntent();
  const album = view === 0;
  const head = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!head.current) return;
    setWidth(head.current.clientWidth);
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(head.current);
    return () => observer.disconnect();
  }, [home]);
  const options = densities.slice(0, width >= 1000 ? 5 : width >= 650 ? 4 : 3);
  const selectedSize = Math.min(size, options.length - 1);
  const per = options[selectedSize];

  const compact = per >= 12 || (per === 6 && width < 850);
  const movies = useMemo(() => catalogue(films), [films]);
  const rows = useMemo(
    () =>
      movies
        .flatMap((row) =>
          finishes.map((_, finish) => {
            const key = keyOf({ id: row.film.id, finish });
            return {
              ...row,
              finish,
              key,
              ...(a.inventory[key] || { qty: 0, at: 0 }),
            };
          }),
        )
        .filter((r) =>
          r.finish === bonusTier
            ? editions[r.series].includes(r.film.id)
            : eligible(r.film.id, r.finish),
        ),
    [movies, a.inventory],
  );
  const byFilm = useMemo(() => {
    const bins = movies.map(() => [] as typeof rows);
    for (const row of rows) bins[row.index].push(row);
    return bins;
  }, [movies, rows]);
  const owned = rows.filter((r) => r.qty),
    total = owned.length + Number(!!a.inventory[exclusive]),
    duplicates = owned.reduce((n, r) => n + r.qty - 1, 0);
  const totals = useMemo(() => collectionStats(a.inventory), [a.inventory]);
  const stats = (
    <div className="stats">
      <div>
        <small>{t("Films", "Films")}</small>
        <b>
          {new Set(owned.map((r) => r.index)).size} <em>/ {movies.length}</em>
        </b>
      </div>
      <div>
        <small>{t("Variantes", "Variants")}</small>
        <b>
          {total} <em>/ {rows.length + Number(!!a.inventory[exclusive])}</em>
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
          <Showcase
            key={a.user?.name}
            account={a}
            films={films}
            config={config}
            home
          />
          <div className="overview">
            {stats}
            <Balance a={a} />
            <button className="solid" onClick={() => go(1)}>
              {t("Ouvrir un booster", "Open a pack")}　↗
            </button>
            <small>
              {t(
                "Gratuités renouvelées à 00 h UTC",
                "Free packs reset at 00:00 UTC",
              )}
            </small>
          </div>
        </section>
        <div className="sectionTitle">
          <h2>{t("Par booster", "By pack")}</h2>
          <small>{t("Films · Variantes", "Films · Variants")}</small>
        </div>
        <div className="editions">
          {series.map((s, i) => {
            const { total: filmsInPack, variants, capacity } = totals[i];
            const found = new Set(
              owned.filter((r) => r.series === i).map((r) => r.film.id),
            ).size;
            const bonuses = owned.filter(
              (r) => r.series === i && r.finish === bonusTier,
            ).length;
            return (
              <button
                key={i}
                onPointerMove={(e) => {
                  if (e.pointerType === "touch") return;
                  const el = e.currentTarget,
                    r = el.getBoundingClientRect();
                  const x = (e.clientX - r.left) / r.width - 0.5,
                    y = (e.clientY - r.top) / r.height - 0.5;
                  el.style.setProperty("--pan", x * 14 + "%");
                  el.style.setProperty("--rise", y * 12 + "%");
                }}
                onClick={() => {
                  setFilter(i);
                  go(7);
                }}
              >
                <span style={{ background: s.base }}>
                  <img src={"/motif" + i + ".svg"} alt="" />
                </span>
                <small>
                  0{i + 1} · {found}/{filmsInPack} · {variants + bonuses}/
                  {capacity + editions[i].length}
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
                  <div style={{ width: (found * 100) / filmsInPack + "%" }} />
                </div>
              </button>
            );
          })}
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
  const term = norm(q.trim());
  const found = rows
    .filter(
      (r) =>
        (filter < 0 || filter === r.series) &&
        (finish < 0 || finish === r.finish) &&
        (!ownership || [true, r.qty > 0, !r.qty, r.qty > 1][ownership]) &&
        (!term ||
          norm(
            r.film.title +
              " " +
              r.film.original +
              " " +
              String(r.index + 1).padStart(3, "0"),
          ).includes(term)),
    )
    .sort((a, b) => {
      switch (sort) {
        case 1:
          return b.at - a.at;
        case 2:
          return a.index - b.index;
        case 3:
          return a.film.title.localeCompare(b.film.title);
        case 4:
          return b.film.date.localeCompare(a.film.date);
        case 5:
          return b.finish - a.finish;
        case 6:
          return b.qty - a.qty;
        default:
          return a.series - b.series || a.index - b.index;
      }
    });
  // Group in rank order so the best matching variant sets the film's position.
  const groups = new Map<number, typeof found>();
  for (const row of found) {
    const group = groups.get(row.index);
    if (group) group.push(row);
    else groups.set(row.index, [row]);
  }
  const ranked = [...groups.values()];
  const filmsFound = ranked.map((group) => group[0]);
  const results = album
    ? filmsFound
    : ranked.flatMap((group) => group.sort((a, b) => a.finish - b.finish));
  const variants = (index: number) => byFilm[index];
  function dropdown(
    label: string,
    items: string[],
    value: number,
    update: (n: number) => void,
  ) {
    return <Picker label={label} items={items} value={value} change={update} />;
  }
  type Row = (typeof rows)[number];
  function miniature(r: Row) {
    const thumb = crop(r, true);
    return thumb ? (
      <span className={"tinyArt f" + r.finish}>{thumb}</span>
    ) : (
      <Card {...r} compact poster={-1} config={config} back={false} />
    );
  }
  function card(r: Row, detail = false) {
    return (
      <div
        key={r.key}
        className={r.qty ? "collected" : "missingCard"}
        {...(!detail && per >= 6 ? intent(r) : {})}
      >
        <Inspect
          shopAction={
            !r.qty && (
              <button
                type="button"
                className="icon shopLink"
                title={
                  r.finish === bonusTier
                    ? t("Voir le display", "View display")
                    : t("Voir au magasin", "View in store")
                }
                aria-label={
                  t("Magasin · ", "Store · ") +
                  r.film.title +
                  " · " +
                  finishes[r.finish]
                }
                onClick={() =>
                  visitStore({
                    id: r.film.id,
                    finish: r.finish,
                    series: r.series,
                  })
                }
              >
                <LuShoppingBag size={17} strokeWidth={1.7} />
              </button>
            )
          }
          quantity={r.qty}
          info={<FilmInfo film={r.film} zoom />}
          filmTitle={r.film.title}
          thumbnail={compact && !detail ? miniature(r) : undefined}
          label={finishes[r.finish]}
          caption={
            detail
              ? (r.finish === bonusTier ? "DX / " : "CT / ") +
                String(r.index + 1).padStart(3, "0")
              : r.film.title
          }
          render={(back, large) => (
            <Card
              {...r}
              config={config}
              poster={-1}
              back={back}
              large={large || (!detail && per === 1)}
              preview={
                back
                  ? undefined
                  : albumPoster(
                      r,
                      large
                        ? "zoom"
                        : detail
                          ? "book"
                          : per >= 6
                            ? "grid"
                            : "reading",
                      config,
                    )
              }
            />
          )}
        />
      </div>
    );
  }
  function entry(row: (typeof rows)[number]) {
    const set = variants(row.index);
    const have = set.filter((item) => item.qty > 0);
    const cover = finish >= 0 || ownership === 2 ? row : have.at(-1) || set[0];
    const openBook = () => book.current?.open(row.index);
    const name = row.film.title + " · " + have.length + " / " + set.length;
    if (compact)
      return (
        <button
          key={row.index}
          aria-label={name}
          onClick={openBook}
          {...(per >= 6 ? intent(cover) : {})}
          className={
            "albumEntry tile " + (cover.qty ? "collected" : "missingCard")
          }
        >
          {miniature(cover)}
        </button>
      );
    return (
      <button
        className={"albumEntry " + (cover.qty ? "collected" : "missingCard")}
        key={row.index}
        aria-label={name}
        onClick={openBook}
        {...(per >= 6 ? intent(cover) : {})}
      >
        <div className="object" {...hover}>
          <div className="physical">
            <Card
              {...cover}
              config={config}
              poster={-1}
              back={false}
              large={per === 1}
              preview={albumPoster(
                cover,
                per >= 6 ? "grid" : "reading",
                config,
              )}
            />
          </div>
        </div>
        <div className="albumMeta">
          <small>CT / {String(row.index + 1).padStart(3, "0")}</small>
          <small>{row.film.date.slice(0, 4)}</small>
        </div>
        <strong>{row.film.title}</strong>
        <div className="track">
          {set.map((item) => (
            <span
              key={item.key}
              data-owned={item.qty > 0}
              title={finishes[item.finish] + " · " + item.qty}
              aria-label={finishes[item.finish] + " ×" + item.qty}
            />
          ))}
          <small>
            {have.length} / {set.length}
          </small>
        </div>
      </button>
    );
  }
  return (
    <>
      {a.inventory[exclusive] && (
        <details className="special">
          <summary>{t("Hors série", "Special edition")} · Duo</summary>
          <div className="displayCards">
            <DuoTile />
          </div>
        </details>
      )}
      <div className="libraryHead" ref={head}>
        {stats}
        <Slide
          items={["Booster", t("Cartes", "Cards")]}
          value={view}
          select={setView}
        />
        <div className="density">
          <small>{t("Par ligne", "Per row")}</small>
          <Slide
            items={options.map(String)}
            value={selectedSize}
            select={resize}
          />
        </div>
      </div>
      <div className="tradeBar">
        <Frame amount={a.wallet.balance} />
        <Recycle a={a} />
      </div>
      <div className="filters">
        <input
          type="search"
          aria-label={t("Recherche", "Search")}
          placeholder={t("Film ou numéro…", "Film or number…")}
          value={q}
          onChange={(e) => {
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
            t("Booster", "Pack"),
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
          {filmsFound.length} {filmsFound.length === 1 ? "film" : "films"}
          {!album && " · " + results.length + t(" variantes", " variants")}
        </small>
        <small className="legend">
          {t(
            "En couleur · obtenues　 /　 En gris · manquantes",
            "Color · collected　 /　 Gray · missing",
          )}
        </small>
      </div>

      {!found.length ? (
        <p>{t("Aucune carte pour ces critères.", "No matching cards.")}</p>
      ) : (
        <Continuous
          key={[per, view, sort, ownership, finish, filter, q].join(":")}
          total={results.length}
          columns={per}
          album={album}
          render={(start, limit) =>
            results
              .slice(start, limit)
              .map((row) => (album ? entry(row) : card(row)))
          }
        />
      )}
      <FilmBook
        ref={book}
        filmsFound={filmsFound}
        variants={variants}
        card={card}
      />
    </>
  );
}

type BookHandle = { open: (index: number) => void };
type BookRow = ReturnType<typeof catalogue>[number] & {
  key: string;
  finish: number;
  qty: number;
  at: number;
};
// Keep the wall mounted while inspecting the selected film.
function FilmBook({
  ref,
  filmsFound,
  variants,
  card,
}: {
  ref: Ref<BookHandle>;
  filmsFound: BookRow[];
  variants: (index: number) => BookRow[];
  card: (row: BookRow, detail: boolean) => ReactNode;
}) {
  const t = useText();
  const [chosen, pick] = useState<number | null>(null);
  const book = useRef<HTMLDialogElement>(null);
  const selected = filmsFound.find((r) => r.index === chosen);
  useImperativeHandle(ref, () => ({ open: pick }), []);
  useLayoutEffect(() => {
    const el = book.current;
    if (selected) present(el);
  }, [selected]);
  return (
    <dialog
      ref={book}
      className="filmBook"
      aria-label={selected?.film.title}
      onClose={(e) => {
        if (e.currentTarget === e.target) pick(null);
      }}
      onClick={(e) => {
        if (e.target === book.current) book.current.close();
      }}
    >
      {selected && (
        <div className="bookContent">
          <div className="bookTop">
            <small>
              {series[selected.series].name}　/　
              {selected.film.date.slice(0, 4)}
            </small>
            <button
              className="icon"
              aria-label={t("Fermer", "Close")}
              onClick={() => book.current?.close()}
            >
              <LuX size={20} strokeWidth={1.65} />
            </button>
          </div>
          <h2>{selected.film.title}</h2>
          <FilmInfo key={selected.index} film={selected.film} />
          <div className="shelf variants" key={selected.index}>
            {variants(selected.index).map((row) => card(row, true))}
          </div>
        </div>
      )}
    </dialog>
  );
}
