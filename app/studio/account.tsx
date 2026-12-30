"use client";
import { useState, useEffect, type FormEvent } from "react";
import { collect, deal, type Piece, type Inventory } from "../../data/draw";
type User = { name: string; mfa: boolean; lang: string; theme: string };
type Result = {
  user: User | null;
  inventory: Inventory;
  rescue?: string;
  secret?: string;
  qr?: string;
  error?: string;
  pieces?: Piece[];
};
import { useText } from "../../art/context";
async function request(data?: object): Promise<Result> {
  const res = await fetch(
    "/api/account",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Cinetype": "1" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "network");
  return json;
}
export function useAccount() {
  const [user, setUser] = useState<User | null>(null),
    [inventory, setInventory] = useState<Inventory>({}),
    [lang, setLang] = useState("fr"),
    [theme, setTheme] = useState("light"),
    [ready, setReady] = useState(false),
    [issue, warn] = useState(false);
  function apply(data: Result) {
    setUser(data.user);
    setInventory(
      data.user
        ? data.inventory
        : JSON.parse(localStorage.getItem("ct.guest") || "{}"),
    );
    setTheme(data.user?.theme || localStorage.getItem("ct.theme") || "light");
    setLang(data.user?.lang || localStorage.getItem("ct.lang") || "fr");
    setReady(true);
  }
  useEffect(() => {
    request()
      .then(apply)
      .catch(() => warn(true));
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  async function preferences(l: string, t: string) {
    if (user) await request({ action: "preferences", lang: l, theme: t });
    else {
      localStorage.setItem("ct.lang", l);
      localStorage.setItem("ct.theme", t);
    }
    setLang(l);
    setTheme(t);
  }
  async function open(index: number) {
    if (!ready) throw Error("network");
    if (user) {
      const data = await request({ action: "draw", series: index });
      setInventory(data.inventory);
      return data.pieces!;
    }
    const pieces = deal(index);
    const saved = collect(inventory, pieces);
    localStorage.setItem("ct.guest", JSON.stringify(saved));
    setInventory(saved);
    return pieces;
  }
  return {
    user,
    inventory,
    lang,
    theme,
    preferences,
    apply,
    open,
    ready,
    issue,
  };
}
export type Account = ReturnType<typeof useAccount>;
export function Profile({ a }: { a: Account }) {
  const t = useText(),
    u = a.user;
  const [mode, set] = useState("login"),
    [message, msg] = useState(""),
    [busy, lock] = useState(false),
    [result, setResult] = useState<Partial<Result>>({});
  const actions: Record<string, string> = {
    lost: t("Remplacer le téléphone", "Replace phone"),
    login: t("Connexion", "Sign in"),
    register: t("Créer un compte", "Create account"),
    reset: t("Réinitialiser le mot de passe", "Reset password"),
    logout: t("Se déconnecter", "Sign out"),
    setup: t(
      "Activer la double authentification",
      "Set up two-factor authentication",
    ),
    confirm: t("Confirmer le code", "Confirm code"),
    disable: t(
      "Désactiver la double authentification",
      "Disable two-factor authentication",
    ),
    renew: t("Renouveler le code de secours", "Replace recovery code"),
  };
  const errors: Record<string, string> = {
    format: t(
      "Vérifiez le nom et la longueur du mot de passe.",
      "Check username and password length.",
    ),
    taken: t("Ce nom est déjà pris.", "Username taken."),
    code: t(
      "Entrez un nouveau code à six chiffres de votre application.",
      "Enter a fresh six-digit code from your authenticator.",
    ),
    invalid: t(
      "Identifiants ou code de secours incorrects.",
      "Incorrect credentials or recovery code.",
    ),
    limit: t(
      "Trop de tentatives. Réessayez dans dix minutes.",
      "Too many attempts. Try again in ten minutes.",
    ),
  };
  const network = t(
    "Enregistrement impossible. Rechargez la page.",
    "Could not save. Reload the page.",
  );
  function change(m: string) {
    set(m);
    msg("");
    setResult({});
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    lock(true);
    msg("");
    try {
      const res = await request({
        ...data,
        action: mode,
        lang: a.lang,
        theme: a.theme,
      });
      if (res.secret) {
        set("confirm");
        setResult(res);
      } else {
        a.apply(res);
        change("login");
        setResult({ rescue: res.rescue });
      }
    } catch (err) {
      msg(errors[(err as Error).message] || network);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="settings">
      <section>
        <small>{t("Compte", "Account")}</small>
        {u && (
          <>
            <h2>{u.name}</h2>
            <p>
              {t("Double authentification", "Two-factor authentication")} ·{" "}
              {u.mfa ? t("Activée", "On") : t("Désactivée", "Off")}
            </p>
          </>
        )}
        {result.rescue ? (
          <div className="rescue">
            <b>
              {t(
                "Conservez ce code hors de l’application.",
                "Save this code outside the app.",
              )}
            </b>
            <p>
              {t(
                "Il ne sera affiché qu’une fois. Il permet de réinitialiser votre mot de passe ou de remplacer un téléphone perdu.",
                "Shown once. Use it to reset your password or replace a lost phone.",
              )}
            </p>
            <code>{result.rescue}</code>
            <button className="solid" onClick={() => change("login")}>
              {t("Code sauvegardé", "Saved")}
            </button>
          </div>
        ) : u && mode === "login" ? (
          <div className="security">
            {[u.mfa ? "disable" : "setup", "renew", "logout"].map((m) => (
              <button key={m} onClick={() => change(m)}>
                {actions[m]} ↗
              </button>
            ))}
          </div>
        ) : (
          <form key={mode} onSubmit={submit}>
            <h2>{actions[mode]}</h2>
            {!u && (
              <label>
                {t("Nom d’utilisateur", "Username")}
                <input
                  name="name"
                  autoComplete="username"
                  required
                  pattern={"[a-zA-Z0-9_\\-]{3,30}"}
                  placeholder={t(
                    "3 à 30 caractères · a-z, 0-9, _ et -",
                    "3–30 characters · a-z, 0-9, _ and -",
                  )}
                />
              </label>
            )}
            {mode === "confirm" && (
              <>
                <p>
                  {t(
                    "Scannez ce QR code dans votre application d’authentification ou saisissez cette clé.",
                    "Scan with your authenticator app or enter this key.",
                  )}
                </p>
                <img width={180} src={result.qr} alt="QR" />
                <code>{result.secret}</code>
              </>
            )}
            {!["confirm", "logout"].includes(mode) && (
              <label>
                {mode === "reset"
                  ? t("Nouveau mot de passe", "New password")
                  : t("Mot de passe", "Password")}
                <input
                  type="password"
                  autoComplete={
                    ["register", "reset"].includes(mode)
                      ? "new-password"
                      : "current-password"
                  }
                  name="password"
                  required
                  minLength={12}
                  maxLength={128}
                  placeholder={t(
                    "12 caractères minimum",
                    "At least 12 characters",
                  )}
                />
              </label>
            )}
            {["disable", "reset", "lost"].includes(mode) && (
              <label>
                {t("Code de secours", "Recovery code")}{" "}
                {mode === "disable" &&
                  t("(si téléphone perdu)", "(if phone lost)")}
                <input
                  type="password"
                  name="rescue"
                  required={mode !== "disable"}
                />
              </label>
            )}
            {(["login", "reset", "confirm", "disable"].includes(mode) ||
              (mode === "renew" && u?.mfa)) && (
              <label>
                {t("Code de l’application", "Authenticator code")}{" "}
                {(!u || mode === "disable") && t("(si activé)", "(if enabled)")}
                <input
                  name="otp"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required={mode === "confirm"}
                  placeholder="000000"
                  autoComplete="one-time-code"
                />
              </label>
            )}
            {mode === "lost" && (
              <p>
                {t(
                  "Le mot de passe et le code de secours désactivent la double authentification. Configurez-la ensuite sur le nouveau téléphone.",
                  "Your password and recovery code disable two-factor authentication. Set it up again on your new phone.",
                )}
              </p>
            )}
            {mode === "register" && (
              <p>
                {t(
                  "Votre compte démarre avec une collection distincte de celle de l’invité.",
                  "Your account starts a separate collection from guest mode.",
                )}
              </p>
            )}
            <button disabled={busy || !a.ready} className="solid">
              {actions[mode]}
            </button>
            {mode === "login" ? (
              <>
                <button type="button" onClick={() => change("register")}>
                  {actions.register}
                </button>
                <button type="button" onClick={() => change("lost")}>
                  {t("Téléphone perdu ?", "Lost phone?")}
                </button>
                <button type="button" onClick={() => change("reset")}>
                  {t("Mot de passe oublié ?", "Forgot password?")}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => change("login")}
              >
                {t("Retour", "Back")}
              </button>
            )}
          </form>
        )}
        {message && <p role="alert">{message}</p>}
      </section>
      <section>
        <small>{t("Préférences", "Preferences")}</small>
        <label>
          {t("Langue", "Language")}
          <select
            value={a.lang}
            onChange={(e) =>
              a.preferences(e.target.value, a.theme).catch(() => msg(network))
            }
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          {t("Thème", "Theme")}
          <select
            value={a.theme}
            onChange={(e) =>
              a.preferences(a.lang, e.target.value).catch(() => msg(network))
            }
          >
            <option value="light">{t("Ivoire", "Ivory")}</option>
            <option value="dark">{t("Carbone", "Carbon")}</option>
            <option value="auto">{t("Système", "System")}</option>
          </select>
        </label>
      </section>
    </div>
  );
}
