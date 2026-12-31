"use client";
import { useEffect, useRef, useState } from "react";
import {
  LuPlus,
  LuArrowUpRight,
  LuArrowLeft,
  LuArrowUp,
  LuArrowDown,
  LuArrowLeftRight,
  LuDownload,
  LuUpload,
  LuX,
  LuCheck,
  LuChevronLeft,
  LuChevronRight,
  LuSearch,
} from "react-icons/lu";
import { series, finishes } from "../../art/tokens";
import { useText } from "../../art/context";
import { present } from "../../art/Inspect";
import { Card } from "../../art/Card";
import { hover } from "../../art/hover";
import { Loader } from "../../art/Loader";
import { artwork, stillFor } from "../../data/covers";
import { catalogue } from "../../data/draw";
import sample from "../../data/sample.json";
import {
  complete,
  validDraft,
  validPath,
  type Desk,
  type Subject,
  type Print,
  type Entry,
  type Draft,
  type RecordDraft,
} from "../../data/workshop";
import { request } from "./account";
import { Picker } from "./Picker";
import "./workshop.css";

const films = catalogue(sample);
const config = {
  secure_base_url: "https://image.tmdb.org/t/p/",
  poster_sizes: ["w500"],
  backdrop_sizes: ["w780"],
};
const local = new Set(
  films.flatMap(({ film }) => [...film.posters, artwork(film, 0)]),
);
function src(path: string, small = false) {
  return local.has(path)
    ? "/details" + path.replace(/\.jpg$/, ".webp")
    : config.secure_base_url + (small ? "w500" : "w1280") + path;
}
const library: Subject[] = films.map(({ film }) => {
  const { id, title, language, runtime, date, posters } = film;
  return {
    id,
    title,
    language,
    runtime,
    date,
    posters,
    backdrops: sample.find((f) => f.id === id)?.backdrops ?? [],
  };
});
function entry(film: Subject): Entry {
  const scene = stillFor(film.id);
  return {
    film,
    note: "",
    prints: finishes.map((_, i) => ({
      path:
        i === 4
          ? artwork(film, 4)
          : scene?.path || film.backdrops[0] || film.posters[0],
      x: i === 4 ? 50 : (scene?.focus ?? 50),
      y: 50,
      caption: i !== 4 && !!(scene || film.backdrops.length),
      status: "pending",
    })),
  };
}
const count = (d: Draft) => d.entries.filter(complete).length;
const api = <T,>(data: object) => request<T>({ action: "atelier", ...data });
function download(draft: Draft) {
  const file = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { ...draft, finishes, ready: count(draft) === 30 },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  const a = document.createElement("a");
  a.href = file;
  a.download =
    "Cinetype-" +
    (draft.title.replace(/[^\p{L}\d]+/gu, "-") || "atelier") +
    ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(file), 10000);
}
export default function Workshop() {
  const t = useText();
  const [desk, setDesk] = useState<Desk>(),
    [active, open] = useState<RecordDraft>(),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  function load() {
    warn("");
    api<Desk>({ op: "list" })
      .then(setDesk)
      .catch(() =>
        warn(
          t(
            "Atelier indisponible. Vérifie ta session.",
            "Workshop unavailable. Check your session.",
          ),
        ),
      );
  }
  useEffect(load, []);
  function create(source: number | null) {
    open({
      id: "",
      revision: 0,
      updated: 0,
      draft: {
        version: 1,
        source,
        title:
          source === null
            ? t("Nouveau booster", "New pack")
            : series[source].name,
        brief: "",
        entries:
          source === null
            ? []
            : library.filter((_, i) => films[i].series === source).map(entry),
      },
    });
  }
  async function restore(f: File) {
    lock(true);
    warn("");
    try {
      if (f.size > 750000) throw Error();
      const { version, title, brief, source, entries } = JSON.parse(
        await f.text(),
      );
      const draft = { version, title, brief, source, entries };
      if (!validDraft(draft) || JSON.stringify(draft).length > 180000)
        throw Error();
      open({ id: "", revision: 0, updated: 0, draft });
    } catch {
      warn(t("Fichier de l’Atelier invalide.", "Invalid workshop file."));
    } finally {
      lock(false);
    }
  }
  if (active && desk)
    return (
      <Editor
        initial={active}
        desk={desk}
        close={() => {
          open(undefined);
          setDesk(undefined);
          load();
        }}
      />
    );
  return (
    <section className="workshop">
      <div className="benchBar">
        <h2>{t("Atelier", "Workshop")}</h2>
        {desk && (
          <>
            <input
              ref={file}
              type="file"
              accept=".json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void restore(f);
                e.target.value = "";
              }}
            />
            <button
              className="tool"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              <LuUpload />
              {t("Importer", "Import")}
            </button>
            <button
              className="solid"
              disabled={busy}
              onClick={() => create(null)}
            >
              <LuPlus />
              {t("Nouveau booster", "New pack")}
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="under" onClick={load}>
            {t("Réessayer", "Retry")}
          </button>
        </p>
      )}
      {!desk && !error && <Loader inline />}
      {desk && (
        <>
          {desk.items.length > 0 && (
            <>
              <h3>{t("Brouillons privés", "Private drafts")}</h3>
              {desk.items.map((r) => (
                <button
                  key={r.id}
                  className="draftLine"
                  onClick={() => open(r)}
                >
                  <b>{r.draft.title || t("Sans titre", "Untitled")}</b>
                  <span>
                    {r.draft.entries.length}/30 films · {count(r.draft)}{" "}
                    {t("validés", "approved")}
                  </span>
                  <LuArrowUpRight />
                </button>
              ))}
            </>
          )}
          <h3>{t("Revoir un booster", "Review a pack")}</h3>
          <p>
            {t(
              "Pars d’une copie privée. Les cartes en circulation restent inchangées.",
              "Start with a private copy. Released cards stay unchanged.",
            )}
          </p>
          <div className="editions">
            {series.map((s, i) => (
              <button key={i} onClick={() => create(i)}>
                <span style={{ background: s.base }}>
                  <img src={"/motif" + i + ".svg"} alt="" />
                </span>
                <small>0{i + 1}　·　30 films</small>
                <strong>
                  {s.name} <LuArrowUpRight />
                </strong>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Editor({
  initial,
  desk,
  close,
}: {
  initial: RecordDraft;
  desk: Desk;
  close: () => void;
}) {
  const t = useText();
  const [d, show] = useState(initial.draft),
    [index, pick] = useState(0),
    [grade, setGrade] = useState(0),
    [side, setSide] = useState(0);
  const [saving, setSaving] = useState(false),
    [error, warn] = useState("");
  const record = useRef(initial),
    pending = useRef<Draft | null>(null),
    writing = useRef(false);
  // Serialize edits and coalesce updates while a save is in flight.
  async function save(next: Draft) {
    pending.current = next;
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    warn("");
    try {
      while (pending.current) {
        const draft: Draft = pending.current;
        pending.current = null;
        const { id, revision } = record.current;
        const meta = await api<Omit<RecordDraft, "draft">>({
          op: "save",
          id: id || null,
          revision,
          draft,
        });
        record.current = { ...meta, draft };
      }
    } catch (e) {
      warn((e as Error).message === "conflict" ? "conflict" : "save");
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  function update(changes: Partial<Draft>) {
    const next = { ...d, ...changes };
    show(next);
    void save(next);
  }
  useEffect(() => {
    if (!saving && !error) return;
    const protect = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [saving, error]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [adding, add] = useState(false);
  const row = d.entries[index],
    pos = side ? 4 : grade;
  function choose(i: number) {
    const rail = document.querySelector<HTMLElement>(".filmRail");
    const button = rail?.children[i] as HTMLElement | undefined;
    if (rail && button) {
      const delta = button.getBoundingClientRect(),
        box = rail.getBoundingClientRect();
      if (delta.top < box.top || delta.bottom > box.bottom)
        rail.scrollTop += delta.top - box.top;
      if (delta.left < box.left || delta.right > box.right)
        rail.scrollLeft += delta.left - box.left;
    }
    pick(i);
    setSide(0);
    setGrade(0);
  }
  function change(e: Partial<Entry>) {
    update({
      entries: d.entries.map((r, i) => (i === index ? { ...r, ...e } : r)),
    });
  }
  function move(delta: number) {
    const entries = d.entries.slice();
    entries.splice(index, 1);
    entries.splice(index + delta, 0, row);
    update({ entries });
    pick(index + delta);
  }
  function remove() {
    if (
      !window.confirm(
        t("Retirer ce film du brouillon ?", "Remove this film from the draft?"),
      )
    )
      return;
    update({ entries: d.entries.filter((_, i) => i !== index) });
    choose(Math.max(0, index - 1));
  }
  const ready = count(d);
  return (
    <section className="workshop">
      <div className="benchBar">
        <button
          className="icon"
          aria-label={t("Retour aux boosters", "Back to packs")}
          disabled={saving}
          onClick={() => {
            if (
              error &&
              !window.confirm(
                t("Quitter sans enregistrer ?", "Leave without saving?"),
              )
            )
              return;
            close();
          }}
        >
          <LuArrowLeft />
        </button>
        <input
          aria-label={t("Nom du booster", "Pack name")}
          className="draftName"
          value={d.title}
          maxLength={100}
          onChange={(e) => update({ title: e.target.value })}
        />
        <span role="status">
          {saving
            ? t("Enregistrement…", "Saving…")
            : error
              ? t("Non enregistré", "Unsaved")
              : record.current.id
                ? t("Enregistré", "Saved")
                : t("Copie privée", "Private copy")}
        </span>
        {!record.current.id && !saving && (
          <button className="tool" onClick={() => save(d)}>
            {t("Enregistrer", "Save")}
          </button>
        )}
        <button className="solid" onClick={() => download(d)}>
          <LuDownload />
          {t("Exporter", "Export")}
        </button>
      </div>
      {error && (
        <p role="alert">
          {error === "conflict"
            ? t(
                "Modifié ailleurs. Exporte ta copie avant de recharger.",
                "Changed elsewhere. Export your copy before reloading.",
              )
            : t(
                "Impossible d’enregistrer. Vérifie ta connexion.",
                "Save failed. Check your connection.",
              )}{" "}
          <button className="under" onClick={() => save(d)}>
            {t("Réessayer", "Retry")}
          </button>
        </p>
      )}
      <details className="brief">
        <summary>{t("Direction artistique", "Art direction")}</summary>
        <textarea
          maxLength={1200}
          aria-label={t("Direction artistique", "Art direction")}
          value={d.brief}
          onChange={(e) => update({ brief: e.target.value })}
          placeholder={t(
            "Ambiance, couleurs, références pour le futur sachet…",
            "Mood, colours, inspiration for the pack…",
          )}
        />
      </details>
      <div className="bench">
        <aside>
          <div className="benchBar">
            <h3>{d.entries.length} / 30 films</h3>
            <button
              className="tool"
              disabled={d.entries.length === 30}
              onClick={() => {
                add(true);
                present(dialog.current);
              }}
            >
              <LuPlus />
              {t("Ajouter", "Add")}
            </button>
          </div>
          <div className="filmRail">
            {d.entries.map((r, i) => (
              <button
                key={r.film.id}
                aria-pressed={i === index}
                onClick={() => choose(i)}
              >
                <small>{String(i + 1).padStart(2, "0")}</small>
                <span>{r.film.title}</span>
                {complete(r) ? (
                  <LuCheck aria-label={t("Validé", "Approved")} />
                ) : r.prints.some((p) => p.status === "no") ? (
                  <LuX aria-label={t("À revoir", "Review")} />
                ) : null}
              </button>
            ))}
          </div>
          <p>
            {ready === 30
              ? t("Prêt pour la création du sachet", "Ready for pack design")
              : ready + " / 30 " + t("films validés", "films approved")}
          </p>
        </aside>
        {row ? (
          <div>
            <div className="benchBar">
              <h3>
                {row.film.title} <small>{row.film.date.slice(0, 4)}</small>
              </h3>
              <button
                className="icon"
                aria-label={t("Remonter", "Move up")}
                disabled={!index}
                onClick={() => move(-1)}
              >
                <LuArrowUp />
              </button>
              <button
                className="icon"
                aria-label={t("Descendre", "Move down")}
                disabled={index === d.entries.length - 1}
                onClick={() => move(1)}
              >
                <LuArrowDown />
              </button>
              <button
                className="icon"
                aria-label={t("Retirer le film", "Remove film")}
                onClick={remove}
              >
                <LuX />
              </button>
            </div>
            <Review
              key={row.film.id}
              {...{ row, pos, grade, setGrade, setSide, change, index, desk }}
            />
            <div className="benchBar stepFilm">
              <button
                disabled={index === 0}
                className="tool"
                onClick={() => choose(index - 1)}
              >
                <LuChevronLeft />
                {t("Précédent", "Previous")}
              </button>
              <button
                className="tool"
                disabled={index === d.entries.length - 1}
                onClick={() => choose(index + 1)}
              >
                {t("Film suivant", "Next film")}
                <LuChevronRight />
              </button>
            </div>
          </div>
        ) : (
          <div className="noFilm">
            <h3>
              {t(
                "Quel film ouvre la collection ?",
                "Which film opens the collection?",
              )}
            </h3>
            <p>
              {t(
                "Ajoute jusqu’à 30 films, puis choisis les images de chaque variante.",
                "Add up to 30 films, then choose the images for each variant.",
              )}
            </p>
          </div>
        )}
      </div>
      <dialog
        className="toolWindow filmPicker"
        ref={dialog}
        onClose={() => add(false)}
        aria-label={t("Ajouter des films", "Add films")}
      >
        {adding && (
          <FilmPicker
            online={desk.online}
            entries={d.entries}
            close={() => dialog.current?.close()}
            append={(rows) => {
              choose(d.entries.length);
              update({ entries: [...d.entries, ...rows] });
              dialog.current?.close();
            }}
          />
        )}
      </dialog>
    </section>
  );
}
function Review({
  row,
  pos,
  grade,
  setGrade,
  setSide,
  change,
  index,
  desk,
}: {
  row: Entry;
  pos: number;
  grade: number;
  setGrade: (v: number) => void;
  setSide: (v: number) => void;
  change: (changes: Partial<Entry>) => void;
  index: number;
  desk: Desk;
}) {
  const t = useText(),
    { film, prints } = row;
  const [group, link] = useState(
    prints
      .slice(0, 4)
      .every(
        (p) =>
          p.path === prints[0].path &&
          p.x === prints[0].x &&
          p.y === prints[0].y,
      ),
  );
  const [more, setMore] = useState<string[]>([]),
    [loading, load] = useState(false),
    [message, msg] = useState("");
  const current = prints[pos];
  const pictures = [
    ...new Set([
      ...prints.map((p) => p.path),
      artwork(film, 0),
      ...prints.flatMap((p) => p.rejected ?? []),
      ...film.posters,
      ...film.backdrops,
      ...(desk.alternatives[film.id] || []),
      ...more,
    ]),
  ];
  function applies(i: number, target = pos) {
    return (
      i === target ||
      (target !== 4 && group && i !== 4 && prints[i].status !== "off")
    );
  }
  function modify(changes: Partial<Print>, single = false) {
    change({
      prints: prints.map((p, i) =>
        (single ? i === pos : applies(i))
          ? {
              ...p,
              ...changes,
              rejected:
                changes.status === "no"
                  ? [...new Set([...(p.rejected ?? []), p.path])].slice(-100)
                  : changes.status === "yes"
                    ? p.rejected?.filter((v) => v !== p.path)
                    : p.rejected,
            }
          : p,
      ),
    });
  }
  function swap() {
    const copy = (source: Print, target: Print): Print => ({
      ...source,
      rejected: target.rejected,
      status: target.status === "off" ? "off" : "pending",
    });
    change({
      prints: prints.map((p, i) =>
        i === 4
          ? copy(prints[grade], p)
          : applies(i, grade)
            ? copy(prints[4], p)
            : p,
      ),
    });
  }
  async function refresh() {
    load(true);
    msg("");
    try {
      const { films } = await api<{ films: Subject[] }>({
        op: "search",
        q: String(film.id),
      });
      const f = films[0];
      setMore([...f.posters, ...f.backdrops]);
    } catch {
      msg(t("Images TMDB indisponibles.", "TMDB images unavailable."));
    } finally {
      load(false);
    }
  }
  const states = {
    yes: t("Validé", "Approved"),
    no: t("À remplacer", "Replace"),
    pending: t("À revoir", "Pending"),
    off: t("Exclue", "Excluded"),
  };
  const [failed, setFailed] = useState<string[]>([]);
  const liveIndex = films.findIndex((r) => r.film.id === film.id);
  function card(i: number) {
    const print = prints[i];
    return (
      <button
        className="proofCard object"
        aria-pressed={i === pos}
        onClick={() => setSide(i === 4 ? 1 : 0)}
        {...hover}
      >
        <div className="physical">
          <Card
            film={{ ...film, overview: "", genres: "", countries: "" }}
            config={config}
            index={liveIndex < 0 ? index : liveIndex}
            finish={i}
            back={false}
            poster={-1}
            print={print}
            preview={
              failed.includes(print.path) ? (
                <span>{t("Image indisponible", "Image unavailable")}</span>
              ) : (
                <img
                  key={print.path}
                  alt=""
                  src={src(print.path)}
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (!el.dataset.retry) {
                      el.dataset.retry = "1";
                      el.src = src(print.path, true);
                    } else setFailed((f) => [...f, print.path]);
                  }}
                />
              )
            }
          />
        </div>
        <span>
          {finishes[i]} <em>{states[print.status]}</em>
        </span>
      </button>
    );
  }
  const off = current.status === "off";
  return (
    <>
      <div className="comparison">
        {card(grade)}
        <button
          className="icon swap"
          disabled={
            prints[grade].status === "off" || prints[4].status === "off"
          }
          title={t("Intervertir les visuels", "Swap images")}
          aria-label={t("Intervertir les visuels", "Swap images")}
          onClick={swap}
        >
          <LuArrowLeftRight />
        </button>
        {card(4)}
      </div>
      <div className="benchBar proofActions">
        <Picker
          label={t("Finition", "Finish")}
          items={finishes.slice(0, 4)}
          value={grade}
          change={(i) => {
            setGrade(i);
            setSide(0);
          }}
        />
        <label>
          <input
            type="checkbox"
            checked={group}
            onChange={(e) => link(e.target.checked)}
          />
          {t("Lier Standard à Holo", "Link Standard to Holo")}
        </label>
        <button
          className="tool"
          disabled={
            !off && prints.filter((p) => p.status !== "off").length === 1
          }
          onClick={() => modify({ status: off ? "pending" : "off" }, true)}
        >
          {off ? t("Rétablir", "Restore") : t("Exclure", "Exclude")}{" "}
          {finishes[pos]}
        </button>
      </div>
      {!off && (
        <>
          <div className="benchBar">
            <b>
              {group && pos !== 4
                ? t("Standard à Holo", "Standard to Holo")
                : finishes[pos]}
            </b>
            <button
              className="tool"
              aria-pressed={current.status === "no"}
              onClick={() => modify({ status: "no" })}
            >
              <LuX />
              {t("Refuser", "Reject")}
            </button>
            <button
              className="tool"
              disabled={failed.includes(current.path)}
              aria-pressed={current.status === "yes"}
              onClick={() => modify({ status: "yes" })}
            >
              <LuCheck />
              {t("Valider", "Approve")}
            </button>
          </div>
          <div className="pictureRail">
            {pictures.map((path, i) => (
              <button
                key={path}
                aria-label={t("Visuel ", "Image ") + (i + 1)}
                data-rejected={current.rejected?.includes(path) || undefined}
                aria-pressed={current.path === path}
                onClick={() =>
                  modify({
                    path,
                    caption: !film.posters.includes(path),
                    x:
                      path === stillFor(film.id)?.path
                        ? stillFor(film.id)!.focus
                        : 50,
                    y: 50,
                    status: "pending",
                  })
                }
              >
                <img
                  src={src(path, true)}
                  alt=""
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.parentElement!.hidden = true;
                  }}
                />
              </button>
            ))}
            {desk.online && !more.length && (
              <button className="tool" onClick={refresh} disabled={loading}>
                + TMDB
              </button>
            )}
          </div>
          <div className="printOptions">
            {pos !== 4 && (
              <label>
                <input
                  type="checkbox"
                  checked={current.caption !== false}
                  onChange={(e) =>
                    modify({ caption: e.target.checked, status: "pending" })
                  }
                />
                {t("Afficher le titre", "Show title")}
              </label>
            )}
            <details>
              <summary>{t("Autre image TMDB", "Other TMDB image")}</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const path = imagePath(
                    new FormData(e.currentTarget).get("picture"),
                  );
                  if (!path) {
                    msg(
                      t(
                        "Lien d’image TMDB invalide.",
                        "Invalid TMDB image URL.",
                      ),
                    );
                    return;
                  }
                  msg("");
                  setMore((prev) => [...prev, path]);
                  modify({ path, x: 50, y: 50, status: "pending" });
                  e.currentTarget.reset();
                }}
              >
                <input
                  required
                  name="picture"
                  placeholder="https://image.tmdb.org/…"
                  aria-label={t("Lien de l’image", "Image URL")}
                />
                <button className="tool">{t("Utiliser", "Use")}</button>
              </form>
            </details>
          </div>
          {message && <p role="alert">{message}</p>}
          <div className="focusControls">
            {(["x", "y"] as const).map((axis) => (
              <label key={axis}>
                {axis === "x"
                  ? t("Horizontal", "Horizontal")
                  : t("Vertical", "Vertical")}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={current[axis]}
                  onChange={(e) =>
                    modify({
                      [axis]: Number(e.target.value),
                      status: "pending",
                    })
                  }
                />
              </label>
            ))}
          </div>
        </>
      )}
      <textarea
        maxLength={600}
        value={row.note}
        aria-label={t("Note de sélection", "Review note")}
        placeholder={t(
          "Note pour ce film ou demande de remplacement…",
          "Note for this film or replacement request…",
        )}
        onChange={(e) => change({ note: e.target.value })}
      />
      <div className="verdicts">
        {prints.map((p, i) => (
          <button
            key={i}
            aria-pressed={i === pos}
            onClick={() => {
              if (i !== 4) setGrade(i);
              setSide(i === 4 ? 1 : 0);
            }}
          >
            {finishes[i]}
            <em>{states[p.status]}</em>
          </button>
        ))}
      </div>
    </>
  );
}

function imagePath(value: unknown) {
  if (typeof value !== "string") return;
  const path = value
    .trim()
    .replace(
      /^https:\/\/(image\.tmdb\.org|media\.themoviedb\.org)\/t\/p\/[\w-]+/,
      "",
    );
  if (validPath(path)) return path;
}
function FilmPicker({
  entries,
  online,
  append,
  close,
}: {
  entries: Entry[];
  online: boolean;
  append: (e: Entry[]) => void;
  close: () => void;
}) {
  const t = useText();
  const [manual, toggle] = useState(false);
  const [query, querySet] = useState(""),
    [extra, setExtra] = useState<Subject[]>([]),
    [selected, select] = useState<Subject[]>([]),
    [busy, lock] = useState(false),
    [msg, warn] = useState("");
  const normalize = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
  const remaining = 30 - entries.length - selected.length;
  const list = [
    ...extra.filter((f) => !library.some((m) => m.id === f.id)),
    ...library.filter((f) =>
      normalize(f.title + " " + f.date.slice(0, 4) + " " + f.id).includes(
        normalize(query),
      ),
    ),
  ];
  async function lookup() {
    lock(true);
    warn("");
    try {
      const { films } = await api<{ films: Subject[] }>({
        op: "search",
        q: query,
      });
      setExtra(films);
      if (!films.length)
        warn(t("Aucun résultat sur TMDB.", "No TMDB results."));
    } catch {
      warn(t("Recherche indisponible.", "Search unavailable."));
    } finally {
      lock(false);
    }
  }
  return (
    <section>
      <div className="bookTop">
        <h2>{t("Ajouter des films", "Add films")}</h2>
        <button
          className="icon"
          aria-label={t("Fermer", "Close")}
          onClick={close}
        >
          <LuX />
        </button>
      </div>
      {!online && (
        <button
          className="under"
          onClick={() => {
            toggle(!manual);
            warn("");
          }}
        >
          {manual
            ? t("Retour au catalogue", "Back to catalogue")
            : t(
                "Ajouter un film hors catalogue",
                "Add a film outside the catalogue",
              )}
        </button>
      )}
      {manual ? (
        <form
          className="manualFilm"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const id = Number(fields.get("id")),
              title = String(fields.get("title")).trim(),
              poster = imagePath(fields.get("poster")),
              still = imagePath(fields.get("still"));
            if (
              !poster ||
              !still ||
              !title ||
              !Number.isSafeInteger(id) ||
              id < 1
            ) {
              warn(
                t(
                  "Vérifie le titre, l’identifiant et les deux liens TMDB.",
                  "Check the title, ID and both TMDB image URLs.",
                ),
              );
              return;
            }
            if (entries.some((r) => r.film.id === id)) {
              warn(t("Film déjà présent.", "Film already included."));
              return;
            }
            append([
              entry({
                id,
                title,
                date: String(fields.get("year")),
                runtime: Number(fields.get("runtime")),
                language: String(fields.get("language")),
                posters: [poster],
                backdrops: [still],
              }),
            ]);
          }}
        >
          <label>
            {t("Titre", "Title")}
            <input name="title" required maxLength={240} />
          </label>
          <label>
            ID TMDB
            <input type="number" name="id" required min={1} />
          </label>
          <label>
            {t("Année", "Year")}
            <input type="number" name="year" required min={1800} max={2200} />
          </label>
          <label>
            {t("Durée (min)", "Length (min)")}
            <input name="runtime" type="number" min={1} required />
          </label>
          <label>
            {t("Langue", "Language")}
            <input
              name="language"
              required
              pattern="[A-Za-z]{2}"
              placeholder="FR"
            />
          </label>
          <label>
            {t("Scène · lien TMDB", "Still · TMDB link")}
            <input
              required
              name="still"
              placeholder="https://image.tmdb.org/…"
            />
          </label>
          <label>
            {t("Affiche · lien TMDB", "Poster · TMDB link")}
            <input
              required
              name="poster"
              placeholder="https://image.tmdb.org/…"
            />
          </label>
          {msg && <p role="alert">{msg}</p>}
          <button className="solid">{t("Ajouter le film", "Add film")}</button>
        </form>
      ) : (
        <>
          <div className="benchBar">
            <input
              type="search"
              maxLength={120}
              value={query}
              placeholder={t(
                "Titre, année ou ID TMDB",
                "Title, year or TMDB ID",
              )}
              aria-label={t("Rechercher un film", "Find a film")}
              onChange={(e) => {
                querySet(e.target.value);
                setExtra([]);
                warn("");
              }}
            />
            {online && (
              <button
                className="tool"
                onClick={lookup}
                disabled={!query.trim() || busy}
              >
                <LuSearch /> TMDB
              </button>
            )}
          </div>
          {msg && <p role="status">{msg}</p>}
          <div className="choicesFilms">
            {!list.length && (
              <p>
                {t(
                  "Aucun film dans cette sélection.",
                  "No films in this selection.",
                )}
              </p>
            )}
            {list.map((f) => {
              const chosen = selected.some((s) => s.id === f.id),
                used = entries.some((e) => e.film.id === f.id);
              return (
                <button
                  key={f.id}
                  disabled={used || (!remaining && !chosen)}
                  aria-pressed={chosen || used}
                  onClick={() =>
                    select(
                      chosen
                        ? selected.filter((s) => s.id !== f.id)
                        : [...selected, f],
                    )
                  }
                >
                  <img src={src(artwork(f, 0), true)} alt="" loading="lazy" />
                  <b>{f.title}</b>
                  <small>{f.date.slice(0, 4)}</small>
                  {chosen || used ? <LuCheck /> : <LuPlus />}
                </button>
              );
            })}
          </div>
          <div className="benchBar">
            <span>{30 - remaining} / 30</span>
            <button
              className="solid"
              disabled={!selected.length || busy}
              onClick={async () => {
                lock(true);
                try {
                  const rows = [];
                  for (const film of selected) {
                    if (!film.runtime && online) {
                      const { films } = await api<{ films: Subject[] }>({
                        op: "search",
                        q: String(film.id),
                      });
                      if (!films[0]) throw Error();
                      rows.push(entry(films[0]));
                    } else rows.push(entry(film));
                  }
                  append(rows);
                } catch {
                  warn(
                    t("Fiche TMDB indisponible.", "TMDB details unavailable."),
                  );
                } finally {
                  lock(false);
                }
              }}
            >
              {t("Ajouter", "Add")} · {selected.length}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
