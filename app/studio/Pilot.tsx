"use client";
import { useEffect, useRef, useState } from "react";
import { LuRefreshCw, LuSearch, LuX } from "react-icons/lu";
import { present } from "../../art/Inspect";
import { series, collectibleFinishes as finishes } from "../../art/tokens";
import { useText } from "../../art/context";
import { Frame } from "../../art/Frame";
import type { Snapshot, Operation } from "../../server/pilot";
import { request } from "./account";
import "./pilot.css";

function Distribution({
  title,
  labels,
  values,
}: {
  title: string;
  labels: string[];
  values: number[];
}) {
  const max = Math.max(...values, 1);
  return (
    <section>
      <h3>{title}</h3>
      {values.map((n, i) => (
        <div className="distribution" key={labels[i]}>
          <span>{labels[i]}</span>
          <div>
            <i style={{ width: (100 * n) / max + "%" }} />
          </div>
          <b>{n}</b>
        </div>
      ))}
    </section>
  );
}
export default function Pilot({ owner }: { owner: string }) {
  const t = useText();
  const [data, set] = useState<Snapshot>(),
    [query, search] = useState(""),
    [busy, lock] = useState(true),
    [error, warn] = useState(false);
  const [selected, select] = useState(""),
    [op, choose] = useState<Operation>();
  const dialog = useRef<HTMLDialogElement>(null);
  const actions = {
    suspend: t("Suspendre", "Suspend"),
    restore: t("Réactiver", "Restore"),
    revoke: t("Fermer les sessions", "End sessions"),
  };
  async function load(
    operation: Operation | "overview" = "overview",
    name?: string,
    signal?: AbortSignal,
  ) {
    lock(true);
    warn(false);
    try {
      const next = await request<Snapshot>(
        { action: "pilot", op: operation, name },
        signal,
      );
      if (!signal?.aborted) {
        set(next);
        choose(undefined);
        dialog.current?.close();
      }
    } catch {
      if (!signal?.aborted) {
        warn(true);
        set(undefined);
        dialog.current?.close();
      }
    } finally {
      if (!signal?.aborted) lock(false);
    }
  }
  useEffect(() => {
    const ctrl = new AbortController();
    void load("overview", undefined, ctrl.signal);
    return () => ctrl.abort();
  }, []);
  const users = data?.accounts ?? [];
  const shown = users.filter((u) =>
    u.name.includes(query.toLowerCase().trim()),
  );
  const user = users.find((u) => u.name === selected);
  const locale = t("fr-FR", "en-US");
  const time = (at: number) =>
    new Date(at).toLocaleString(locale, {
      dateStyle: "short",
      timeStyle: "short",
    });
  const metrics = [
    [t("Comptes", "Accounts"), users.length],
    [
      t("Cartes en circulation", "Cards in circulation"),
      users.reduce((sum, u) => sum + u.copies, 0),
    ],
    [
      t("Doublons", "Duplicates"),
      users.reduce((sum, u) => sum + u.copies - u.variants, 0),
    ],
    [
      t("Solde cumulé", "Total balance"),
      users.reduce((sum, u) => sum + u.balance, 0),
    ],
  ] as const;
  return (
    <section className="pilot" aria-busy={busy}>
      <div className="pilotHead">
        <h2>{t("Pilotage", "Dashboard")}</h2>
        <button disabled={busy} onClick={() => load()}>
          <LuRefreshCw size={16} />{" "}
          {busy ? t("Actualisation…", "Updating…") : t("Actualiser", "Refresh")}
        </button>
      </div>
      {error && (
        <p role="alert">
          {t(
            "Accès ou opération impossible. Actualise les données.",
            "Access or action unavailable. Refresh the data.",
          )}
        </p>
      )}
      {data && (
        <>
          <small>
            {t(
              "Comptes inscrits · hors invités",
              "Registered accounts · excluding guests",
            )}{" "}
            · {time(data.at)}
          </small>
          <div className="indicators">
            {metrics.map(([label, value], i) => (
              <div key={label}>
                <small>{label}</small>
                <strong>
                  {i === 3 ? (
                    <Frame amount={value} />
                  ) : (
                    value.toLocaleString(locale)
                  )}
                </strong>
              </div>
            ))}
          </div>
          <div className="distributions">
            <Distribution
              title={t("Par finition", "By finish")}
              labels={[...finishes, t("Exclusive", "Exclusive")]}
              values={data.tiers}
            />
            <Distribution
              title={t("Par booster", "By pack")}
              labels={series.map((s) => s.name)}
              values={data.packs}
            />
          </div>
          <div className="pilotHead">
            <h3>
              {t("Comptes", "Accounts")} · {shown.length}
            </h3>
            <label>
              <LuSearch size={16} />
              <input
                aria-label={t("Rechercher un compte", "Find account")}
                placeholder={t("Nom d’utilisateur", "Username")}
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
          <div className="roster">
            <div>
              <span>{t("Compte", "Account")}</span>
              <span>{t("Cartes", "Cards")}</span>
              <span>{t("Variantes", "Variants")}</span>
              <span>{t("Solde", "Balance")}</span>
              <span>{t("État", "State")}</span>
            </div>
            {shown.map((u) => (
              <button
                key={u.name}
                onClick={() => {
                  select(u.name);
                  choose(undefined);
                  present(dialog.current);
                }}
              >
                <b>{u.name}</b>
                <span>{u.copies}</span>
                <span>{u.variants}</span>
                <Frame amount={u.balance} />
                <span>
                  {u.name === owner
                    ? t("Moi", "Me")
                    : u.blocked
                      ? t("Suspendu", "Suspended")
                      : t("Actif", "Active")}
                </span>
              </button>
            ))}
          </div>
          {!shown.length && (
            <p>{t("Aucun compte trouvé.", "No matching accounts.")}</p>
          )}
          {data.log.length > 0 && (
            <section className="pilotLog">
              <h3>{t("Dernières actions", "Recent actions")}</h3>
              {data.log.map((l, i) => (
                <div key={i}>
                  <small>{time(l.at)}</small>
                  <span>
                    {actions[l.op]} · <b>{l.target}</b>
                  </span>
                </div>
              ))}
            </section>
          )}
        </>
      )}
      <dialog
        className="toolWindow pilotDialog"
        aria-label={t("Gestion du compte", "Account management")}
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        {user && (
          <section>
            <div className="bookTop">
              <h3>{user.name}</h3>
              <button
                className="icon"
                aria-label={t("Fermer", "Close")}
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                <LuX />
              </button>
            </div>
            <p>
              {user.provider || t("Mot de passe", "Password")} ·{" "}
              {user.mfa
                ? t("Double authentification activée", "2FA enabled")
                : t("Sans double authentification locale", "No local 2FA")}
            </p>
            <p>
              {user.sessions} session(s) · {user.copies} {t("cartes", "cards")}{" "}
              · <Frame amount={user.balance} />
            </p>
            {user.name === owner ? (
              <small>
                {t("Compte propriétaire protégé", "Protected owner account")}
              </small>
            ) : op ? (
              <>
                <p>
                  {op === "suspend"
                    ? t(
                        "Les sessions seront fermées et la connexion sera bloquée jusqu’à réactivation. La collection sera conservée.",
                        "Sessions will end and sign-in will be blocked until restored. The collection will be kept.",
                      )
                    : op === "restore"
                      ? t(
                          "Ce compte pourra se reconnecter.",
                          "This account will be able to sign in again.",
                        )
                      : t(
                          "Ce compte sera déconnecté de tous ses appareils.",
                          "This account will be signed out on every device.",
                        )}
                </p>
                <div className="pilotActions">
                  <button disabled={busy} onClick={() => choose(undefined)}>
                    {t("Annuler", "Cancel")}
                  </button>
                  <button
                    className="solid"
                    disabled={busy}
                    onClick={() => load(op, user.name)}
                  >
                    {t("Confirmer", "Confirm")} · {actions[op]}
                  </button>
                </div>
              </>
            ) : (
              <div className="pilotActions">
                <button
                  disabled={!user.sessions || busy}
                  onClick={() => choose("revoke")}
                >
                  {actions.revoke}
                </button>
                <button
                  disabled={busy}
                  onClick={() => choose(user.blocked ? "restore" : "suspend")}
                >
                  {user.blocked ? actions.restore : actions.suspend}
                </button>
              </div>
            )}
          </section>
        )}
      </dialog>
    </section>
  );
}
