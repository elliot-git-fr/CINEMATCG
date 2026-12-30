import { useRef, useState } from "react";
import { LuRecycle, LuX } from "react-icons/lu";
import { useText } from "../../art/context";
import { Frame } from "../../art/Frame";
import { present } from "../../art/Inspect";
import { finishes } from "../../art/tokens";
import { offers, quote, returns, salvage } from "../../data/economy";
import type { Account } from "./account";

export function Balance({ a }: { a: Account }) {
  const t = useText();
  const available = offers.map((_, i) => quote(a.wallet, i, 1).available);
  const min = Math.min(...available),
    max = Math.max(...available);
  return (
    <div className="walletBar">
      <span>
        <Frame amount={a.wallet.balance} /> Frames
      </span>
      <span>
        {min === max ? min : min + "–" + max}{" "}
        {max === 1
          ? t("booster disponible", "pack available")
          : t("boosters disponibles", "packs available")}
      </span>
      <span>
        {a.wallet.free}{" "}
        {t(
          a.wallet.free === 1 ? "gratuit restant" : "gratuits restants",
          "free remaining",
        )}
      </span>
    </div>
  );
}
export function Recycle({ a }: { a: Account }) {
  const t = useText(),
    dialog = useRef<HTMLDialogElement>(null);
  const [tiers, choose] = useState<number[]>([]),
    [busy, lock] = useState(false),
    [error, warn] = useState(false),
    [earned, show] = useState(0);
  const all = returns.map((_, i) => i);
  const { counts } = salvage(a.inventory, all);
  const { credit } = salvage(a.inventory, tiers);
  async function submit() {
    lock(true);
    try {
      await a.recycle(tiers, credit);
      show(credit);
      dialog.current?.close();
    } catch {
      warn(true);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="recycling">
      <button
        className="recycleAction"
        disabled={!counts.some(Boolean)}
        onClick={() => {
          choose([]);
          warn(false);
          present(dialog.current);
        }}
      >
        <LuRecycle aria-hidden />
        {t("Recycler les doubles", "Recycle duplicates")}
      </button>
      <span role="status">{earned > 0 && <>+{earned} Frames</>}</span>
      <dialog
        ref={dialog}
        className="toolWindow recycleWindow"
        aria-label={t("Recyclage", "Recycling")}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <section>
          <div className="bookTop">
            <h3>{t("Mes doubles", "My duplicates")}</h3>
            <button
              className="icon"
              aria-label={t("Fermer", "Close")}
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <LuX size={20} />
            </button>
          </div>
          <p>
            {t(
              "Choisissez les raretés à recycler. Vous gardez un exemplaire de chaque carte. Cette opération est définitive.",
              "Select rarities to recycle. You keep one copy of each card. This is permanent.",
            )}
          </p>
          {finishes.map((name, i) => (
            <label key={name}>
              <input
                type="checkbox"
                disabled={busy || !counts[i]}
                checked={tiers.includes(i)}
                onChange={(e) =>
                  choose(
                    e.target.checked
                      ? [...tiers, i]
                      : tiers.filter((x) => x !== i),
                  )
                }
              />
              <b>{name}</b>
              <span>
                {counts[i]} × {returns[i]}
              </span>
              <Frame amount={counts[i] * returns[i]} />
            </label>
          ))}
          {error && (
            <p role="alert">
              {t(
                "Vérifiez votre collection et réessayez.",
                "Check your collection and retry.",
              )}
            </p>
          )}
          <footer>
            <button
              className="solid"
              disabled={busy || !credit}
              onClick={submit}
            >
              {t("Recycler pour", "Recycle for")} <Frame amount={credit} />
            </button>
          </footer>
        </section>
      </dialog>
    </div>
  );
}
