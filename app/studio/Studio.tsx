"use client";
import { useState } from "react";
import { brand, finishes, materials, palette, series } from "../../art/tokens";
import { Mark, Motif } from "../../art/Print";
import { Opening } from "../../art/Opening";
import { Inspect } from "../../art/Inspect";
import { Booster } from "../../art/Booster";
import { Card, Poster } from "../../art/Card";
import { links, image, type Film, type Config } from "../../data/model";
const tabs = [
  "Brand",
  "Boosters",
  "Cards",
  "Materials",
  "Film Data",
  "Responsive",
];
function Brand() {
  return (
    <>
      <section className="logos">
        {["Projection", "Photogrammes", "Obturateur"].map((name, i) => (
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
            {name} <small>{color}</small>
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
      <h2>Grille et motifs</h2>
      <p>
        Six colonnes, un axe central. La marque occupe le haut du sachet, le
        motif le centre et la série le pied. Sur les cartes, les marges
        protègent l’affiche entière.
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
            {s.motif}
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
  return (
    <section className="data">
      <div>
        <h2>{f.title}</h2>
        <small>{f.live ? "API TMDB · fr-FR" : "Extrait TMDB · anglais"}</small>
        <p>{f.overview}</p>
        <dl>
          {Object.entries({
            "Titre original": f.original,
            "Titre français": f.french,
            Réalisation: f.director,
            Sortie: f.date,
            Durée: f.runtime + " min",
            Pays: f.countries,
            Langue: f.language,
            Genres: f.genres,
            TMDB: f.id,
            IMDb: f.imdb,
            Letterboxd: f.letterboxd ? "Redirection vérifiée" : "Non vérifié",
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || "Indisponible"}</dd>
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
              {j ? "Backdrops" : "Affiches"} ({paths.length})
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
                      Voir sur la carte ↗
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
  const [tab, go] = useState(1),
    [mode, set] = useState(0),
    [index, pick] = useState(0),
    [poster, select] = useState(-1),
    [dark, theme] = useState(false),
    [size, resize] = useState(300);
  const f = films[index],
    card = tab === 2,
    pack = tab === 1,
    res = tab === 5;
  function change(i: number) {
    go(i);
    set(0);
  }
  return (
    <div className={dark ? "studio dark" : "studio"}>
      <header>
        <div className="inner">
          <button className="logo" onClick={() => change(1)}>
            <Mark />
            {brand}
          </button>
          <nav>
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={i === tab}
                onClick={() => change(i)}
              >
                {t}
              </button>
            ))}
          </nav>
          <button
            className="theme icon"
            title="Changer le fond du studio"
            onClick={() => theme(!dark)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20">
              <circle
                cx="10"
                cy="10"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path d="M10 2a8 8 0 0 1 0 16Z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </header>
      <main className="inner">
        <div className="toolbar">
          <h1>{tabs[tab]}</h1>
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
              aria-label="Affiche"
              value={poster}
              onChange={(e) => select(+e.target.value)}
            >
              <option value="-1">Affiche auto</option>
              {f.posters.map((p, i) => (
                <option key={p} value={i}>
                  Affiche {i + 1}
                </option>
              ))}
            </select>
          )}
          {res && (
            <label>
              {size} px{" "}
              <input
                aria-label="Largeur"
                type="range"
                min="140"
                max="550"
                value={size}
                onChange={(e) => resize(+e.target.value)}
              />
            </label>
          )}
          {(pack || card) && (
            <div className="modes">
              {(pack ? ["Recto", "Verso", "Matière"] : ["Recto", "Verso"]).map(
                (m, i) => (
                  <button
                    key={m}
                    aria-pressed={mode === i}
                    onClick={() => set(i)}
                  >
                    {m}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
        {tab === 0 && <Brand />}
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
              key={tab + "-" + mode + "-" + index}
              style={
                res
                  ? ({ "--width": size + "px" } as React.CSSProperties)
                  : undefined
              }
            >
              {(pack || res) &&
                series.map((s, i) => (
                  <Inspect
                    key={s.name}
                    booster
                    action={
                      pack && (
                        <Opening index={i} films={films} config={config} />
                      )
                    }
                    label={s.name}
                    caption={"Série 0" + (i + 1)}
                    initial={mode === 1}
                    render={(back) => (
                      <Booster index={i} back={back} bare={mode === 2} />
                    )}
                  />
                ))}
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
                ? "Touchez ou cliquez sur une carte pour l’agrandir."
                : "Utilisez les commandes sous chaque pièce pour la retourner ou l’agrandir."}
            </div>
            {card && (
              <button className="detail" onClick={() => change(4)}>
                Fiche du film · {f.title} ↗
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
                {m}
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
                Réponse TMDB incomplète. Les fiches indisponibles utilisent
                l’extrait local.
              </p>
            )}
            <footer>
              <img src="/tmdb.svg" width="94" alt="TMDB" />
              This product uses the TMDB API but is not endorsed or certified by
              TMDB.
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
