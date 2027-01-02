import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LuLock, LuX } from "react-icons/lu";
import { Card } from "../../art/Card";
import { hover } from "../../art/hover";
import { Frame } from "../../art/Frame";
import { Mark } from "../../art/Print";
import { present } from "../../art/Inspect";
import { useText } from "../../art/context";
import { albumPoster } from "../../art/AlbumPoster";
import { finishes, series } from "../../art/tokens";
import { catalogue, eligible, keyOf } from "../../data/draw";
import { prices } from "../../data/store";
import type { Config, Film } from "../../data/model";
import type { Account } from "./account";
import { Picker } from "./Picker";
import { FilmInfo } from "./CollectionTools";

type Row = ReturnType<typeof catalogue>[number];
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();

export type ShopTarget = { id: number; finish: number; series: number };
export function Store({
  target,
  back,
  a,
  films,
  config,
}: {
  target?: ShopTarget;
  back: boolean;
  a: Account;
  films: Film[];
  config: Config;
}) {
  const t = useText(),
    modal = useRef<HTMLDialogElement>(null);
  const [pack, filter] = useState(0),
    [rarity, select] = useState(0),
    [query, search] = useState("");
  const [item, show] = useState<Row>(),
    [finish, choose] = useState(0),
    [busy, lock] = useState(false),
    [error, warn] = useState(false),
    [bought, confirm] = useState(false);
  const movies = useMemo(() => catalogue(films), [films]);
  function missing(row: Row, tier: number) {
    return (
      eligible(row.film.id, tier) &&
      !a.inventory[keyOf({ id: row.film.id, finish: tier })]?.qty
    );
  }
  const term = normalize(query);
  const results = movies.flatMap((row) => {
    if (
      (pack && row.series !== pack - 1) ||
      (term &&
        !normalize(
          [
            row.film.title,
            row.film.original,
            String(row.index + 1).padStart(3, "0"),
          ].join(" "),
        ).includes(term))
    )
      return [];
    const tier = finishes.findIndex(
      (_, i) => (!rarity || rarity === i + 1) && missing(row, i),
    );
    return tier < 0 ? [] : [{ row, tier }];
  });
  const open = useCallback((row: Row, tier: number) => {
    show(row);
    choose(tier);
    warn(false);
    confirm(false);
    present(modal.current);
  }, []);
  const handled = useRef<ShopTarget>(undefined);
  useEffect(() => {
    if (!target || target === handled.current) return;
    const row = movies.find((r) => r.film.id === target.id);
    if (row && missing(row, target.finish)) {
      handled.current = target;
      open(row, target.finish);
    }
  }, [target, open, movies]);
  const price = prices[finish],
    remaining = a.wallet.balance - price;
  async function buy() {
    if (!item || busy || bought || remaining < 0 || !missing(item, finish))
      return;
    lock(true);
    warn(false);
    try {
      await a.buy(item.film.id, finish);
      confirm(true);
    } catch {
      warn(true);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="singles">
      <div className="filters">
        <input
          type="search"
          aria-label={t("Recherche", "Search")}
          placeholder={t("Film ou numéro…", "Film or number…")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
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
          items={[t("Toutes les raretés", "All rarities"), ...finishes]}
          value={rarity}
          change={select}
        />
      </div>
      {!results.length && (
        <p role="status">
          {t(
            "Aucune carte manquante pour cette sélection.",
            "No missing cards for this selection.",
          )}
        </p>
      )}
      <div className="marketGrid">
        {results.map(({ row, tier }, i) => (
          <Listing
            key={row.index}
            row={row}
            tier={tier}
            initial={i < 8}
            back={back}
            config={config}
            open={open}
          />
        ))}
      </div>
      <dialog
        ref={modal}
        className="toolWindow sale"
        aria-label={t("Carte à l’unité", "Single card")}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => show(undefined)}
        onClick={(e) => {
          if (!busy && e.target === modal.current) modal.current.close();
        }}
      >
        {item && (
          <section>
            <div className="bookTop">
              <small>
                {series[item.series].name}　·　CT /{" "}
                {String(item.index + 1).padStart(3, "0")}
              </small>
              <button
                className="icon"
                disabled={busy}
                onClick={() => modal.current?.close()}
                aria-label={t("Fermer", "Close")}
              >
                <LuX size={20} />
              </button>
            </div>
            <div className="saleGrid">
              <div className="object" {...hover} key={finish + String(bought)}>
                <div className="physical">
                  <Cover
                    row={item}
                    tier={finish}
                    large
                    bought={bought}
                    config={config}
                  />
                </div>
              </div>
              <div>
                <h2>{item.film.title}</h2>
                <small>{item.film.date.slice(0, 4)}</small>
                <div className="buyOptions">
                  {finishes.map(
                    (name, i) =>
                      eligible(item.film.id, i) && (
                        <button
                          key={name}
                          disabled={busy || !missing(item, i)}
                          aria-pressed={finish === i}
                          onClick={() => {
                            choose(i);
                            confirm(false);
                            warn(false);
                          }}
                        >
                          {name}
                          {missing(item, i) ? (
                            <Frame amount={prices[i]} />
                          ) : (
                            <small>{t("Obtenue", "Owned")}</small>
                          )}
                        </button>
                      ),
                  )}
                </div>
                {bought ? (
                  <p role="status">
                    {finishes[finish]} ·{" "}
                    {t("Ajoutée à la collection", "Added to collection")}
                  </p>
                ) : (
                  <>
                    {finish === 4 && (
                      <p>
                        {t(
                          "L’illustration sera révélée après l’achat.",
                          "The artwork will be revealed after purchase.",
                        )}
                      </p>
                    )}
                    <div className="balanceAfter">
                      {remaining < 0
                        ? t("Montant manquant", "Short by")
                        : t("Solde après achat", "Balance after purchase")}{" "}
                      <Frame amount={Math.abs(remaining)} />
                    </div>
                    {error && (
                      <p role="alert">
                        {t(
                          "Achat impossible. Vérifiez le solde et la collection.",
                          "Unable to buy. Check your balance and collection.",
                        )}
                      </p>
                    )}
                    <button
                      className="solid purchase"
                      disabled={
                        busy ||
                        !a.ready ||
                        remaining < 0 ||
                        !missing(item, finish)
                      }
                      onClick={buy}
                    >
                      {t("Acheter", "Buy")} <Frame amount={price} />
                    </button>
                  </>
                )}
                {bought && (
                  <div className="balanceAfter">
                    {t("Solde", "Balance")} <Frame amount={a.wallet.balance} />
                  </div>
                )}
              </div>
            </div>
            <FilmInfo film={item.film} />
          </section>
        )}
      </dialog>
    </section>
  );
}

function Cover({
  row,
  tier,
  config,
  large = false,
  bought = false,
}: {
  row: Row;
  tier: number;
  config: Config;
  large?: boolean;
  bought?: boolean;
}) {
  const t = useText();
  if (tier === 4 && !(large && bought))
    return (
      <div
        className="sealedPrint"
        aria-label={t("Illustration secrète", "Secret artwork")}
      >
        <Mark />
        <span>
          <LuLock size="1em" /> Full Art
        </span>
      </div>
    );
  return (
    <Card
      {...row}
      config={config}
      finish={tier}
      back={false}
      large={large}
      poster={-1}
      preview={albumPoster(
        { ...row, finish: tier, qty: large && bought ? 1 : 0 },
        large ? "zoom" : "reading",
        config,
      )}
    />
  );
}

// Keep the full scroll range and keyboard targets. Only nearby tiles need the artwork.
const viewers = new WeakMap<Element, (visible: boolean) => void>();
let viewport: IntersectionObserver | undefined;
const Listing = memo(function Listing({
  row,
  tier,
  back,
  config,
  initial,
  open,
}: {
  row: Row;
  tier: number;
  back: boolean;
  config: Config;
  initial: boolean;
  open: (row: Row, tier: number) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(initial);
  const [turned, prepare] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    viewport ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          viewers.get(entry.target)?.(entry.isIntersecting);
      },
      { rootMargin: "450px 0px" },
    );
    viewers.set(el, setVisible);
    viewport.observe(el);
    return () => {
      viewport?.unobserve(el);
      viewers.delete(el);
    };
  }, []);
  useEffect(() => {
    if (visible && back) prepare(true);
  }, [visible, back]);
  return (
    <button ref={ref} className="listing" onClick={() => open(row, tier)}>
      <div className="object" {...hover}>
        <div className="physical">
          <div className="cardRotor" data-back={back}>
            {visible && (
              <>
                <div className="cardSide" aria-hidden={back}>
                  <Cover row={row} tier={tier} config={config} />
                </div>
                <div className="cardSide" aria-hidden={!back}>
                  {(back || turned) && (
                    <Card
                      {...row}
                      config={config}
                      finish={tier}
                      back
                      poster={-1}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <strong>{row.film.title}</strong>
      <span>
        {finishes[tier]} <Frame amount={prices[tier]} />
      </span>
    </button>
  );
});
