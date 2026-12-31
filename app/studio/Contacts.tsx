import { useEffect, useState } from "react";
import { LuArrowUpRight, LuX, LuRefreshCw, LuArrowLeft } from "react-icons/lu";
import { useText } from "../../art/context";
import { Showcase } from "./CollectionTools";
import type { Film, Config } from "../../data/model";
import type { ContactList, Portrait } from "../../data/contacts";
import { request } from "./account";

export function Contacts({
  me,
  list,
  sync,
  films,
  config,
}: {
  me: string;
  list?: ContactList;
  sync: (op: string, name: string) => Promise<void>;
  films: Film[];
  config: Config;
}) {
  const t = useText();
  const [copied, setCopied] = useState(false);
  const [portrait, view] = useState<Portrait>(),
    [name, setName] = useState(""),
    [busy, lock] = useState(true),
    [error, warn] = useState(false);
  async function run(op: string, name = "") {
    lock(true);
    warn(false);
    try {
      const data = { action: "contacts", op, name };
      if (op === "view") view(await request<Portrait>(data));
      else await sync(op, name);
      if (op === "invite") setName("");
    } catch {
      warn(true);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    void run("list");
  }, []);
  if (portrait)
    return (
      <>
        <button className="under" onClick={() => view(undefined)}>
          <LuArrowLeft /> Contacts
        </button>
        <section className="hero">
          <Showcase
            home
            readonly
            films={films}
            config={config}
            account={{
              showcase: portrait.showcase,
              inventory: Object.fromEntries(
                portrait.showcase.map((key) => [key, { qty: 1, at: 0 }]),
              ),
            }}
          />
          <div className="overview">
            <h2 className="friendName">{portrait.name}</h2>
            <div className="stats">
              <div>
                <small>Films</small>
                <b>{portrait.films}</b>
              </div>
              <div>
                <small>{t("Variantes", "Variants")}</small>
                <b>{portrait.variants}</b>
              </div>
              <div>
                <small>{t("Doubles", "Duplicates")}</small>
                <b>{portrait.duplicates}</b>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  return (
    <div className="settings contacts" aria-busy={busy}>
      <section>
        <div className="bookTop">
          <h2>Contacts</h2>
          <button
            className="icon"
            aria-label={t("Actualiser", "Refresh")}
            disabled={busy}
            onClick={() => run("list")}
          >
            <LuRefreshCw size={17} />
          </button>
        </div>
        {!!list?.notices.length && (
          <div className="inbox" role="status">
            {list.notices.map((n) => (
              <p key={n.id}>
                <b>{n.actor}</b>{" "}
                {
                  {
                    joined: t(
                      "a utilisé votre code de parrainage.",
                      "used your referral code.",
                    ),
                    active: t(
                      "a ouvert son premier booster. Parrainage validé.",
                      "opened their first pack. Referral confirmed.",
                    ),
                    accepted: t(
                      "a accepté votre invitation.",
                      "accepted your request.",
                    ),
                  }[n.kind]
                }
              </p>
            ))}
            <button
              className="under"
              disabled={busy}
              onClick={() => run("seen", String(list.notices[0].id))}
            >
              {t("Marquer comme lu", "Mark as read")}
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run("invite", name);
          }}
        >
          <label>
            {t("Nom d’utilisateur", "Username")}
            <input
              autoCapitalize="none"
              autoComplete="off"
              maxLength={60}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button className="solid" disabled={busy || !name.trim()}>
            {t("Envoyer une invitation", "Send request")}
          </button>
        </form>
        {error && (
          <p role="alert">
            {t(
              "Action impossible. Vérifiez le pseudo ou actualisez les contacts.",
              "Check the username or refresh your contacts.",
            )}
          </p>
        )}
        <p>
          {t(
            "Après acceptation, vous partagez vos vitrines et vos statistiques de collection.",
            "Once accepted, you share showcases and collection stats.",
          )}
        </p>
        {list &&
          (["incoming", "friends", "outgoing"] as const).map(
            (group) =>
              list[group].length > 0 && (
                <div key={group}>
                  <small>
                    {
                      {
                        incoming: t("Invitations reçues", "Requests"),
                        friends: t("Amis", "Friends"),
                        outgoing: t("En attente", "Pending"),
                      }[group]
                    }
                  </small>
                  {list[group].map((n) => (
                    <div className="friendRow" key={n}>
                      {group === "friends" ? (
                        <button disabled={busy} onClick={() => run("view", n)}>
                          {n} <LuArrowUpRight />
                        </button>
                      ) : (
                        <span>{n}</span>
                      )}
                      {group === "incoming" && (
                        <button
                          className="under"
                          disabled={busy}
                          onClick={() => run("accept", n)}
                        >
                          {t("Accepter", "Accept")}
                        </button>
                      )}
                      <button
                        className="icon"
                        aria-label={t("Retirer ", "Remove ") + n}
                        disabled={busy}
                        onClick={() => {
                          if (
                            group !== "friends" ||
                            confirm(
                              t("Retirer ce contact ?", "Remove this friend?"),
                            )
                          )
                            void run("remove", n);
                        }}
                      >
                        <LuX size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              ),
          )}
      </section>
      <section>
        <h2>{t("Parrainage", "Referrals")}</h2>
        <p>
          {t(
            "Partagez votre pseudo. Vos proches le saisissent à la création de leur compte et valident leur parrainage en ouvrant leur premier booster.",
            "Share your username. Friends enter it when creating an account and qualify by opening their first pack.",
          )}
        </p>
        <div className="friendRow">
          <b>{me}</b>
          <button
            className="under"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(me);
                setCopied(true);
              } catch {
                window.prompt(t("Copier le pseudo", "Copy username"), me);
              }
            }}
          >
            {copied ? t("Copié", "Copied") : t("Copier", "Copy")}
          </button>
        </div>
        <p>
          {t("Parrainages validés", "Qualified referrals")} ·{" "}
          {list?.referrals ?? "—"}
        </p>
        <p>
          {t(
            "Retrouvez vos récompenses dans Mission. Trois parrainages débloquent Duo, une carte hors série.",
            "Claim rewards in Mission. Three referrals unlock Duo, a special edition card.",
          )}
        </p>
      </section>
    </div>
  );
}
