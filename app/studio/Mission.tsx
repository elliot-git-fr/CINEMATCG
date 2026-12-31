import { request } from "./account";
import type { ContactList } from "../../data/contacts";
import { useEffect, useState } from "react";
import { LuCheck, LuArrowUpRight } from "react-icons/lu";
import { Frame } from "../../art/Frame";
import { useText } from "../../art/context";
import { series } from "../../art/tokens";
import { missions } from "../../data/missions";
import type { Account } from "./account";

export function Mission({
  a,
  go,
  view,
}: {
  a: Account;
  go: () => void;
  view: (index: number) => void;
}) {
  const t = useText();
  const [busy, lock] = useState(false),
    [message, notify] = useState("");
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!a.user) return;
    let active = true;
    const refresh = () =>
      request<ContactList>({ action: "contacts", op: "list" })
        .then((data) => {
          if (active) setCount(data.referrals);
        })
        .catch(() => {});
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [a.user]);
  const referrals = Math.max(count, a.tracking?.referrals ?? 0);
  const { sponsors, objectives, collections, bonus, available } = missions(
    a.wallet,
    a.inventory,
    a.tracking ? { ...a.tracking, referrals } : undefined,
  );
  const labels = {
    visit: t("Passer au studio", "Visit the studio"),
    open: t("Ouvrir un booster", "Open a pack"),
    cards: t("Tirer 10 cartes", "Draw 10 cards"),
    themes: t("Explorer deux thèmes de boosters", "Open packs from two themes"),
    free: t("Ouvrir les trois boosters gratuits", "Open all three free packs"),
    bonus: t("Terminer les cinq missions", "Complete all five missions"),
  };
  async function collect() {
    lock(true);
    try {
      await a.claim();
      notify(t("Récompenses récupérées.", "Rewards claimed."));
    } catch {
      notify(
        t(
          "Vérifiez votre solde et réessayez.",
          "Check your balance and try again.",
        ),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <div className="mission">
      <section>
        <div className="missionHead">
          <h2>{t("Aujourd’hui", "Today")}</h2>
          <small>{bonus.value} / 5</small>
        </div>
        <div className="progressTrack">
          <div style={{ width: bonus.value * 20 + "%" }} />
        </div>
        {objectives.map((g, i) => (
          <div
            className={"taskLine" + (g.id === "bonus" ? " bonusLine" : "")}
            key={g.id}
          >
            <span className="taskMark" data-done={g.done}>
              {g.done ? (
                <LuCheck aria-label={t("Terminé", "Complete")} />
              ) : (
                String(i + 1).padStart(2, "0")
              )}
            </span>
            <span>
              {labels[g.id as keyof typeof labels]}
              {!g.done && g.target > 1 && (
                <small>
                  {" "}
                  {Math.min(g.value, g.target)} / {g.target}
                </small>
              )}
            </span>
            <span className="taskReward" data-paid={g.paid}>
              {g.paid ? (
                <small>{t("Reçu", "Claimed")}</small>
              ) : (
                <Frame amount={g.amount} />
              )}
            </span>
          </div>
        ))}
        <div className="missionFoot">
          <small>{t("Renouvellement à 00 h UTC", "Resets at 00:00 UTC")}</small>
          <button className="under" onClick={go}>
            Boosters <LuArrowUpRight />
          </button>
        </div>
      </section>
      <section>
        <div className="missionHead">
          <h2>{t("Collections", "Collections")}</h2>
          <small>{t("Paliers uniques", "One-time rewards")}</small>
        </div>
        <p>
          {t(
            "Par thème, gagnez 25, 50 puis 100 Frames à 10, 20 puis 30 films. Réunissez toutes les variantes pour 250 Frames de plus.",
            "Per theme, earn 25, 50 and 100 Frames at 10, 20 and 30 films. Collect every variant for another 250 Frames.",
          )}
        </p>
        {collections.map((c, i) => {
          const next = c.goals.find((g) => !g.done);
          const ready = c.goals
            .filter((g) => g.done && !g.paid)
            .reduce((s, g) => s + g.amount, 0);
          const value = next?.id.endsWith("-3") ? c.variants : c.films;
          return (
            <button key={i} className="setLine" onClick={() => view(i)}>
              <img
                src={"/motif" + i + ".svg"}
                alt=""
                style={{ background: series[i].base }}
              />
              <span>
                {series[i].name}
                <small>
                  {c.films}/{c.total} films · {c.variants}/{c.capacity}{" "}
                  {t("variantes", "variants")}
                </small>
              </span>
              <span className="setPrize">
                {ready ? (
                  <>
                    <small>{t("À retirer", "Ready")}</small>
                    <Frame amount={ready} />
                  </>
                ) : next ? (
                  <>
                    <small>
                      {value}/{next.target}
                    </small>
                    <Frame amount={next.amount} />
                  </>
                ) : (
                  <LuCheck aria-label={t("Terminé", "Complete")} />
                )}
              </span>
            </button>
          );
        })}
      </section>
      <section>
        <div className="missionHead">
          <h2>{t("Parrainage", "Referrals")}</h2>
          <small>{Math.min(referrals, 5)} / 5</small>
        </div>
        <p>
          {t(
            "Un proche saisit votre pseudo à l’inscription puis ouvre son premier booster. À trois parrainages, vous recevez aussi la carte hors série Duo.",
            "Friends enter your username at registration and open their first pack. Three referrals also unlock the special edition Duo card.",
          )}
        </p>
        {sponsors.map((g) => (
          <div key={g.id} className="taskLine sponsorLine">
            <span className="taskMark" data-done={g.done}>
              {g.done ? <LuCheck /> : g.target}
            </span>
            <span>
              {g.target}{" "}
              {g.target === 1
                ? t("filleul actif", "active referral")
                : t("filleuls actifs", "active referrals")}
              {g.card && " · Duo"}
            </span>
            <span className="taskReward">
              {g.paid ? (
                <small>{t("Reçu", "Claimed")}</small>
              ) : (
                <Frame amount={g.amount} />
              )}
            </span>
          </div>
        ))}
        {!a.user && (
          <p>
            {t(
              "Connectez-vous pour parrainer vos proches.",
              "Sign in to refer friends.",
            )}
          </p>
        )}
      </section>
      <div className="claimBar">
        <span>
          <small>{t("Solde", "Balance")}</small>{" "}
          <Frame amount={a.wallet.balance} />
        </span>
        <span role="status">{message}</span>
        <button
          className="solid"
          disabled={busy || !available}
          onClick={collect}
        >
          {available ? (
            <>
              {t("Récupérer", "Claim")} <Frame amount={available} />
            </>
          ) : (
            t("À jour", "Up to date")
          )}
        </button>
      </div>
    </div>
  );
}
