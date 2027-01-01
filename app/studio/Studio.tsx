"use client";
import { offers } from "../../data/economy";
import { Contacts } from "./Contacts";
import { Frame } from "../../art/Frame";
import { Store } from "./Store";
import { Mission } from "./Mission";
import { LoaderPreview } from "./LoaderPreview";
import { DrawContext, English, useText } from "../../art/context";
import { useAccount, Profile } from "./account";
import { Library, Slide } from "./Library";
import { usePageReady } from "./usePageReady";
import { Nav } from "./Nav";
import { useState, useEffect } from "react";
import { brand, finishes, materials, palette, series } from "../../art/tokens";
import { Loader } from "../../art/Loader";
import { Mark, Motif } from "../../art/Print";
import { PackInfo, Showcase } from "./CollectionTools";
import { Opening } from "../../art/Opening";
import { Inspect } from "../../art/Inspect";
import { Booster } from "../../art/Booster";
import { Card, Poster } from "../../art/Card";
import { links, image, type Film, type Config } from "../../data/model";
function titles(en: boolean) {
  return [
    "Brand",
    en ? "Store" : "Magasin",
    "Cards",
    "Materials",
    "Film Data",
    "Responsive",
    en ? "Home" : "Accueil",
    "Collection",
    en ? "Profile" : "Profil",
    "Loader",
    "Mission",
  ];
}
function Brand() {
  const t = useText();
  return (
    <>
      <section className="logos">
        {[
          "Projection",
          t("Photogrammes", "Frames"),
          t("Obturateur", "Shutter"),
        ].map((name, i) => (
          <div key={name}>
            <div>
              <Mark variant={i} />
              {brand}
            </div>
            <small>
              0{i + 1} / {name}
            </small>
          </div>
        ))}
      </section>
      <section className="palette">
        {Object.entries(palette).map(([name, color]) => (
          <div key={color}>
            <div style={{ background: color }} />
            {t(
              name,
              (
                {
                  Carbone: "Carbon",
                  Ivoire: "Ivory",
                  Argent: "Silver",
                  Ardoise: "Slate",
                } as Record<string, string>
              )[name] || name,
            )}{" "}
            <small>{color}</small>
          </div>
        ))}
      </section>
      <section className="logos">
        <div>
          Archivo Variable<b>Aa 01</b>
        </div>
        <div>
          Bodoni Moda<b>Aa 02</b>
        </div>
        <div>
          IBM Plex Mono<b>Aa 03</b>
        </div>
      </section>
      <h2>{t("Grille et motifs", "Grid and patterns")}</h2>
      <p>
        {t(
          "Six colonnes, un axe central. La marque occupe le haut du sachet, le motif le centre et la série le pied. Sur les cartes, les marges protègent l’affiche entière.",
          "Six columns on a central axis. The brand sits at the top, the pattern in the middle and the series at the bottom. Card margins preserve the full poster.",
        )}
      </p>
      <div className="grid series">
        {series.map((s, i) => (
          <div
            className="proof"
            key={s.name}
            style={{ color: s.ink, backgroundColor: s.base }}
          >
            <Motif index={i} />
            <div className="grain" />
            {t(
              s.motif,
              [
                "Aperture",
                "Event horizon",
                "Persistence",
                "Palace",
                "Flight study",
                "New Wave",
              ][i],
            )}
          </div>
        ))}
      </div>
    </>
  );
}
function Data({
  f,
  config,
  choose,
}: {
  f: Film;
  config: Config;
  choose: (i: number) => void;
}) {
  const t = useText();
  return (
    <section className="data">
      <div>
        <h2>{f.title}</h2>
        <small>
          {f.live
            ? "API TMDB · fr-FR"
            : t("Extrait TMDB · anglais", "TMDB sample · English")}
        </small>
        <p>{f.overview}</p>
        <dl>
          {Object.entries({
            [t("Titre original", "Original title")]: f.original,
            [t("Titre français", "French title")]: f.french,
            [t("Réalisation", "Director")]: f.director,
            [t("Sortie", "Released")]: f.date,
            [t("Durée", "Runtime")]: f.runtime + " min",
            [t("Pays", "Country")]: f.countries,
            [t("Langue", "Language")]: f.language,
            Genres: f.genres,
            TMDB: f.id,
            IMDb: f.imdb,
            Letterboxd: f.letterboxd
              ? t("Redirection vérifiée", "Verified redirect")
              : t("Non vérifié", "Unverified"),
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || t("Indisponible", "Unavailable")}</dd>
            </div>
          ))}
        </dl>
        <div className="links">
          {Object.entries(links(f)).map(([key, url]) => (
            <a target="_blank" rel="noreferrer" key={key} href={url}>
              {key} ↗
            </a>
          ))}
        </div>
      </div>
      <div>
        {[f.posters, f.backdrops].map((paths, j) => (
          <section key={j}>
            <h3>
              {j ? "Backdrops" : t("Affiches", "Posters")} ({paths.length})
            </h3>
            <div className={"images row" + j}>
              {paths.map((path, i) => (
                <div key={path}>
                  <a
                    href={image(config, path, 9999, !!j)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Poster
                      path={path}
                      config={config}
                      alt={f.title + " " + (i + 1)}
                      wide={!!j}
                      size={j ? "440px" : "210px"}
                    />
                  </a>
                  {!j && (
                    <button onClick={() => choose(i)}>
                      {t("Voir sur la carte", "View on card")} ↗
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
export default function Studio({
  films,
  config,
  error,
}: {
  films: Film[];
  config: Config;
  error: boolean;
}) {
  const a = useAccount(),
    en = a.lang === "en",
    t = (fr: string, eng: string) => (en ? eng : fr),
    tabs = titles(en);
  const [filter, setFilter] = useState(-1);
  const [tab, go] = useState(6),
    [mode, set] = useState(0),
    [index, pick] = useState(0),
    [poster, select] = useState(-1),
    [size, resize] = useState(300);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("auth")) go(8);
  }, []);
  const [shop, setShop] = useState(0);
  const f = films[index],
    card = tab === 2,
    pack = tab === 1 && shop === 0,
    res = tab === 5;
  const identity = [0, 2, 3, 5, 9];
  const { main, ready } = usePageReady(
    identity.includes(tab) ? 0 : tab,
    a.ready || a.issue,
  );
  const rewards = a.ready && a.goals.available > 0;

  function change(i: number) {
    setShop(0);
    go(i);
    set(0);
  }
  return (
    <English.Provider value={en}>
      <DrawContext.Provider value={a}>
        <div className={"studio " + a.theme}>
          <header>
            <div className="inner">
              <button className="logo" onClick={() => change(6)}>
                <Mark />
                {brand}
              </button>
              <Nav notice={rewards || a.profileAlert}>
                {[6, 1, 7, 10, 0, 8].map((i) => (
                  <button
                    key={i}
                    data-notice={
                      (i === 10 && rewards) ||
                      (i === 8 && a.profileAlert) ||
                      undefined
                    }
                    aria-description={
                      i === 10 && rewards
                        ? t("Récompenses à récupérer", "Rewards available")
                        : i === 8 && a.profileAlert
                          ? t("Nouvelles activités", "New activity")
                          : undefined
                    }
                    aria-pressed={
                      i === 0 ? tab === 4 || identity.includes(tab) : tab === i
                    }
                    onClick={() => {
                      if (i === 7) setFilter(-1);
                      change(i);
                    }}
                  >
                    {i === 0 ? "Identity" : tabs[i]}
                  </button>
                ))}
              </Nav>
            </div>
          </header>
          {!ready && <Loader />}
          <main ref={main} className="inner" aria-busy={!ready}>
            {a.issue && (
              <p role="alert">
                {t(
                  "Serveur indisponible. Rechargez la page.",
                  "Server unavailable. Reload the page.",
                )}
              </p>
            )}
            {identity.includes(tab) && (
              <div className="identity">
                <Slide
                  items={identity.map((i) => tabs[i])}
                  value={identity.indexOf(tab)}
                  select={(i) => change(identity[i])}
                />
              </div>
            )}
            {tab !== 6 && tab !== 8 && (
              <div className="toolbar">
                <h1>{tabs[tab]}</h1>
                {tab === 1 && (
                  <div className="shopTabs">
                    <Slide
                      items={[en ? "Packs" : "Boosters", t("Cartes", "Cards")]}
                      value={shop}
                      select={setShop}
                    />
                  </div>
                )}
                {(card || res || tab === 4) && (
                  <select
                    aria-label="Film"
                    value={index}
                    onChange={(e) => {
                      pick(+e.target.value);
                      select(-1);
                    }}
                  >
                    {films.map((film, i) => (
                      <option key={film.id} value={i}>
                        {film.title} ({film.date.slice(0, 4)})
                      </option>
                    ))}
                  </select>
                )}
                {card && (
                  <select
                    aria-label={t("Affiche Full Art", "Full Art poster")}
                    value={poster}
                    onChange={(e) => select(+e.target.value)}
                  >
                    <option value="-1">
                      {t("Full Art auto", "Auto Full Art")}
                    </option>
                    {f.posters.map((p, i) => (
                      <option key={p} value={i}>
                        {t("Affiche Full Art", "Full Art poster")} {i + 1}
                      </option>
                    ))}
                  </select>
                )}
                {res && (
                  <label>
                    {size} px{" "}
                    <input
                      aria-label={t("Largeur", "Width")}
                      type="range"
                      min="140"
                      max="550"
                      value={size}
                      onChange={(e) => resize(+e.target.value)}
                    />
                  </label>
                )}
                {(tab === 1 || card) && (
                  <Slide
                    items={en ? ["Front", "Back"] : ["Recto", "Verso"]}
                    value={mode}
                    select={set}
                  />
                )}
              </div>
            )}
            {(tab === 6 || tab === 7) && (
              <Library
                key={tab}
                home={tab === 6}
                films={films}
                config={config}
                account={a}
                go={change}
                filter={filter}
                setFilter={setFilter}
              />
            )}
            {tab === 8 && (
              <Profile
                a={a}
                contacts={
                  a.user && (
                    <Contacts
                      list={a.contacts}
                      sync={a.syncContacts}
                      me={a.user.name}
                      films={films}
                      config={config}
                    />
                  )
                }
              >
                <Showcase account={a} films={films} config={config} />
              </Profile>
            )}
            {tab === 9 && <LoaderPreview />}
            {tab === 10 && (
              <Mission
                a={a}
                go={() => change(1)}
                view={(i) => {
                  setFilter(i);
                  change(7);
                }}
              />
            )}
            {tab === 0 && <Brand />}
            {tab === 1 && (
              <div className="marketHeading">
                <h2>
                  {pack
                    ? t("Boosters disponibles", "Available packs")
                    : t("Cartes manquantes", "Missing cards")}
                </h2>
                <Frame amount={a.wallet.balance} />
              </div>
            )}
            {tab === 1 && shop === 1 && (
              <Store back={mode === 1} a={a} films={films} config={config} />
            )}
            {(pack || card || res) && (
              <>
                <div
                  className={
                    res
                      ? "sizes"
                      : card
                        ? "grid objects cards"
                        : "grid objects series"
                  }
                  key={tab + "-" + index}
                  style={
                    res
                      ? ({ "--width": size + "px" } as React.CSSProperties)
                      : undefined
                  }
                >
                  {(pack || res) &&
                    series.map((s, i) => {
                      const render = (onOpenPack?: () => void) => (
                        <Inspect
                          key={s.name}
                          booster
                          onOpenPack={onOpenPack}
                          action={
                            pack && <PackInfo a={a} films={films} index={i} />
                          }
                          label={s.name}
                          caption={
                            pack
                              ? offers[i].price + " Frames"
                              : t("Série 0", "Series 0") + (i + 1)
                          }
                          initial={mode === 1}
                          render={(back) => <Booster index={i} back={back} />}
                        />
                      );
                      return pack ? (
                        <Opening
                          key={s.name}
                          index={i}
                          films={films}
                          config={config}
                          trigger={render}
                        />
                      ) : (
                        render()
                      );
                    })}
                  {(card || res) &&
                    finishes.map((name, i) => (
                      <Inspect
                        key={name}
                        label={name}
                        caption={"CT / " + String(index + 1).padStart(3, "0")}
                        initial={mode === 1}
                        render={(back, big) => (
                          <Card
                            film={f}
                            index={index}
                            config={config}
                            finish={i}
                            back={back}
                            poster={poster}
                            large={big}
                          />
                        )}
                      />
                    ))}
                </div>
                <div className="note">
                  <svg
                    width="16"
                    height="18"
                    viewBox="0 0 16 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  >
                    <path d="M2 2L13 10L8 10L11 16L9 17L6 11L2 15Z" />
                  </svg>
                  {card
                    ? t(
                        "Touchez ou cliquez sur une carte pour l’agrandir.",
                        "Tap or click a card to enlarge it.",
                      )
                    : t(
                        "Utilisez les commandes sous chaque pièce pour la retourner ou l’agrandir.",
                        "Use the controls below each item to flip or enlarge it.",
                      )}
                </div>
                {card && (
                  <button className="detail" onClick={() => change(4)}>
                    {t("Fiche du film", "Film details")} · {f.title} ↗
                  </button>
                )}
              </>
            )}
            {tab === 3 && (
              <section className="materials">
                {materials.map((m, i) => (
                  <div key={m}>
                    <div className={"swatch m" + i}>
                      <Mark />
                      <div className="grain" />
                      <div className="varnish" />
                      <div className="holo" />
                    </div>
                    {en
                      ? [
                          "Matte paper",
                          "Silver",
                          "Gold",
                          "Holography",
                          "Spot varnish",
                          "Foil",
                        ][i]
                      : m}
                  </div>
                ))}
              </section>
            )}
            {tab === 4 && (
              <>
                <Data
                  key={index}
                  f={f}
                  config={config}
                  choose={(i) => {
                    select(i);
                    change(2);
                  }}
                />
                {error && (
                  <p>
                    {t(
                      "Réponse TMDB incomplète. Les fiches indisponibles utilisent l’extrait local.",
                      "Incomplete TMDB response. Missing entries use local data.",
                    )}
                  </p>
                )}
                <footer>
                  <img src="/tmdb.svg" width="94" alt="TMDB" />
                  This product uses the TMDB API but is not endorsed or
                  certified by TMDB.
                </footer>
              </>
            )}
          </main>
        </div>
      </DrawContext.Provider>
    </English.Provider>
  );
}
