"use client";
import { buyDisplay, displayQuote } from "../../data/display";
import type { ContactList } from "../../data/contacts";
import { purchase, prices } from "../../data/store";
import { LuCoffee, LuArrowUpRight } from "react-icons/lu";
import { Information } from "./Information";
import { missions } from "../../data/missions";
import {
  useRef,
  useMemo,
  useCallback,
  useState,
  useEffect,
  type FormEvent,
} from "react";
import { collect, batch, type Piece, type Inventory } from "../../data/draw";
import { today, quote, spend, salvage, type Wallet } from "../../data/economy";
import { progress, record, claim, type Progress } from "../../data/missions";
type User = {
  atelier?: boolean;
  provider?: string;
  name: string;
  mfa: boolean;
  lang: string;
  theme: string;
};
type Result = {
  guestTestCredit?: boolean;
  wallet?: Wallet;
  progress?: Progress;
  user: User | null;
  inventory: Inventory;
  showcase?: string[];
  rescue?: string;
  secret?: string;
  qr?: string;
  error?: string;
  pieces?: Piece[];
  providers?: string[];
};
import { Loader } from "../../art/Loader";
import { Picker } from "./Picker";
import { SiApple, SiDiscord } from "react-icons/si";
import { FcGoogle } from "react-icons/fc";
const socials = [
  ["google", "Google", FcGoogle],
  ["apple", "Apple", SiApple],
  ["discord", "Discord", SiDiscord],
] as const;
import { useText } from "../../art/context";
export async function request<T = Result>(
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(
    "/api/account",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Cinetype": "1" },
          body: JSON.stringify(data),
          signal,
        }
      : { cache: "no-store" },
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "network");
  return json;
}
function guest(testCredit = false) {
  const saved = JSON.parse(localStorage.getItem("ct.game") || "null");
  const wallet = today(saved?.wallet);
  const game = {
    wallet,
    progress: progress(wallet.day, saved?.progress),
    inventory: (saved?.inventory ??
      JSON.parse(localStorage.getItem("ct.guest") || "{}")) as Inventory,
    credited: saved?.credited === true,
  };
  if (testCredit && !game.credited) {
    game.wallet.balance += 500000;
    game.credited = true;
    localStorage.setItem("ct.game", JSON.stringify(game));
  }
  return game;
}
export function useAccount() {
  const [wallet, setWallet] = useState(() => today());
  const [tracking, track] = useState<Progress>();
  const [showcase, display] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [providers, enable] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null),
    [inventory, setInventory] = useState<Inventory>({}),
    [lang, setLang] = useState("fr"),
    [theme, setTheme] = useState("light"),
    [ready, setReady] = useState(false),
    [issue, warn] = useState(false);
  useEffect(() => {
    const refresh = () => setWallet((old) => today(old));
    const timer = setTimeout(
      refresh,
      Date.parse(wallet.day + "T00:00:00Z") + 86400000 - Date.now() + 50,
    );
    const sync = (e: StorageEvent) => {
      if (!user && e.key === "ct.game") {
        const saved = guest();
        setWallet(saved.wallet);
        setInventory(saved.inventory);
        track(saved.progress);
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", sync);
    };
  }, [user, wallet.day]);
  const [contacts, setContacts] = useState<ContactList>();
  const sequence = useRef(0);
  const syncContacts = useCallback(async (op = "list", name = "") => {
    const seq = ++sequence.current;
    const next = await request<ContactList>({ action: "contacts", op, name });
    if (seq === sequence.current)
      setContacts((old) =>
        JSON.stringify(old) === JSON.stringify(next) ? old : next,
      );
  }, []);
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      if (!document.hidden) void syncContacts().catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      sequence.current++;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [user, syncContacts]);
  const referrals = Math.max(
    contacts?.referrals ?? 0,
    tracking?.referrals ?? 0,
  );
  const goals = useMemo(
    () =>
      missions(
        wallet,
        inventory,
        tracking ? { ...tracking, referrals } : undefined,
      ),
    [wallet, inventory, tracking, referrals],
  );
  const profileAlert = !!(
    contacts?.incoming.length || contacts?.notices.length
  );
  function apply(data: Result) {
    if (data.user?.name !== user?.name) setContacts(undefined);
    if (data.providers) enable(data.providers);
    setUser(data.user);
    display(
      data.user
        ? (data.showcase ?? [])
        : JSON.parse(localStorage.getItem("ct.showcase") || "[]"),
    );
    const game = data.user ? data : guest(data.guestTestCredit);
    setWallet(today(game.wallet));
    setInventory(game.inventory);
    track(game.progress);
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
    if (user) {
      setSaving(true);
      try {
        await request({ action: "preferences", lang: l, theme: t });
      } finally {
        setSaving(false);
      }
    } else {
      localStorage.setItem("ct.lang", l);
      localStorage.setItem("ct.theme", t);
    }
    setLang(l);
    setTheme(t);
  }
  async function transact(
    action: "display" | "draw" | "recycle" | "claim" | "buy",
    params: {
      id?: number;
      finish?: number;
      series?: number;
      count?: number;
      cost?: number;
      tiers?: number[];
      credit?: number;
    },
  ) {
    if (!ready) throw Error("network");
    if (user) {
      try {
        const result = await request({ action, ...params });
        setWallet(result.wallet!);
        setInventory(result.inventory);
        track(result.progress);
        return result.pieces ?? [];
      } catch (e) {
        if (e instanceof Error && e.message === "price") apply(await request());
        throw e;
      }
    }
    const update = () => {
      const saved = guest();
      let pieces: Piece[] = [];
      if (action === "display") {
        const result = buyDisplay(
          saved.wallet,
          saved.inventory,
          params.series!,
          params.cost,
        );
        saved.wallet = result.wallet;
        pieces = result.pieces;
        saved.inventory = collect(saved.inventory, pieces);
        record(saved.progress, params.series!, pieces);
      } else if (action === "draw") {
        saved.wallet = spend(
          saved.wallet,
          params.series!,
          params.count!,
          params.cost,
        );
        pieces = batch(params.series!, params.count!);
        saved.inventory = collect(saved.inventory, pieces);
        record(saved.progress, params.series!, pieces);
      } else if (action === "buy") {
        const piece = { id: params.id!, finish: params.finish! };
        saved.wallet = purchase(
          saved.wallet,
          saved.inventory,
          piece,
          params.cost,
        );
        saved.inventory = collect(saved.inventory, [piece]);
      } else if (action === "claim") {
        claim(saved.wallet, saved.inventory, saved.progress);
      } else {
        const result = salvage(saved.inventory, params.tiers!);
        if (!result.credit || result.credit !== params.credit)
          throw Error("price");
        saved.inventory = result.inventory;
        saved.wallet.balance += result.credit;
      }
      localStorage.setItem("ct.game", JSON.stringify(saved));
      setWallet(saved.wallet);
      setInventory(saved.inventory);
      track(saved.progress);
      return pieces;
    };
    return navigator.locks
      ? navigator.locks.request("ct.game", update)
      : update();
  }
  function open(index: number, count: number, display = false) {
    if (display)
      return transact("display", {
        series: index,
        cost: displayQuote(index, wallet.balance).cost,
      });
    return transact("draw", {
      series: index,
      count,
      cost: quote(wallet, index, count).cost,
    });
  }
  return {
    user,
    inventory,
    wallet,
    tracking,
    contacts,
    syncContacts,
    profileAlert,
    referrals,
    goals,
    buy: (id: number, finish: number) =>
      transact("buy", { id, finish, cost: prices[finish] }),
    claim: () => transact("claim", {}),
    recycle: (tiers: number[], credit: number) =>
      transact("recycle", { tiers, credit }),
    showcase,
    async saveShowcase(selection: string[]) {
      if (user) await request({ action: "showcase", selection });
      else localStorage.setItem("ct.showcase", JSON.stringify(selection));
      display(selection);
    },
    lang,
    theme,
    preferences,
    apply,
    open,
    ready,
    providers,
    saving,
    issue,
  };
}
export type Account = ReturnType<typeof useAccount>;
import { Slide } from "./Library";
import dynamic from "next/dynamic";
const Pilot = dynamic(() => import("./Pilot"), {
  loading: () => <Loader inline />,
});
const Workshop = dynamic(() => import("./Workshop"), {
  loading: () => <Loader inline />,
});
function Coffee() {
  const t = useText();
  const handle = process.env.NEXT_PUBLIC_COFFEE_HANDLE;
  const url =
    handle && /^[a-zA-Z0-9_-]+$/.test(handle)
      ? "https://buymeacoffee.com/" + handle
      : null;
  return (
    <div className="coffee">
      <LuCoffee size={21} aria-hidden />
      <div>
        <strong>{t("Soutenir Cinétype", "Support Cinétype")}</strong>
        <p>
          {t(
            "Un café pour m’aider à faire vivre le projet.",
            "Buy me a coffee to help keep the project going.",
          )}
        </p>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            Buy Me a Coffee <LuArrowUpRight aria-hidden />
          </a>
        ) : (
          <span>
            Buy Me a Coffee · {t("Bientôt disponible", "Coming soon")}
          </span>
        )}
      </div>
    </div>
  );
}
export function Profile({
  identity,
  contacts,
  a,
  children,
}: {
  a: Account;
  identity: React.ReactNode;
  children: React.ReactNode;
  contacts: React.ReactNode;
}) {
  const t = useText(),
    u = a.user;
  const [panel, pick] = useState(0);
  const [mode, set] = useState("login"),
    [message, msg] = useState(""),
    [busy, lock] = useState(false),
    [result, setResult] = useState<Partial<Result>>({});
  useEffect(() => {
    if (new URLSearchParams(location.search).get("auth") === "failed") {
      msg(
        t(
          "Connexion interrompue. Réessayez depuis votre profil.",
          "Sign-in interrupted. Try again from your profile.",
        ),
      );
      history.replaceState(null, "", location.pathname);
    }
  }, []);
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
    sponsor: t("Pseudo de parrain introuvable.", "Sponsor username not found."),
    suspended: t("Compte suspendu.", "Account suspended."),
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
    <>
      {!result.rescue && (
        <div className="profileTabs" data-owner={u?.atelier || undefined}>
          <Slide
            items={
              u
                ? [
                    t("Compte", "Account"),
                    "Contacts",
                    t("Informations", "Information"),
                    ...(u.atelier
                      ? [
                          t("Atelier", "Workshop"),
                          t("Pilotage", "Dashboard"),
                          "Identity",
                        ]
                      : []),
                  ]
                : [t("Compte", "Account"), t("Informations", "Information")]
            }
            alertAt={a.profileAlert ? 1 : undefined}
            value={!u && panel === 2 ? 1 : panel}
            select={(i) => pick(!u && i === 1 ? 2 : i)}
          />
        </div>
      )}
      {panel === 5 && u?.atelier && !result.rescue ? (
        identity
      ) : panel === 4 && u?.atelier && !result.rescue ? (
        <Pilot owner={u.name} />
      ) : panel === 3 && u?.atelier && !result.rescue ? (
        <Workshop key={u.name} />
      ) : panel === 2 && !result.rescue ? (
        <Information />
      ) : u && panel === 1 && !result.rescue ? (
        contacts
      ) : (
        <div className="settings" aria-busy={busy || a.saving}>
          <section>
            {u && (
              <>
                <h2>{u.name}</h2>
                {u.provider ? (
                  <p>
                    {t(
                      "Connexion et sécurité gérées par",
                      "Sign-in and security managed by",
                    )}{" "}
                    {socials.find((s) => s[0] === u.provider)?.[1]}
                  </p>
                ) : (
                  <p>
                    {t("Double authentification", "Two-factor authentication")}{" "}
                    · {u.mfa ? t("Activée", "On") : t("Désactivée", "Off")}
                  </p>
                )}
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
                {(u.provider
                  ? ["logout"]
                  : [u.mfa ? "disable" : "setup", "renew", "logout"]
                ).map((m) => (
                  <button key={m} onClick={() => change(m)}>
                    {actions[m]} ↗
                  </button>
                ))}
              </div>
            ) : (
              <form key={mode} onSubmit={submit}>
                <h2>{actions[mode]}</h2>
                {mode === "login" && (
                  <>
                    <div className="socials">
                      {socials.map(([id, name, Icon]) => (
                        <button
                          key={id}
                          type="button"
                          aria-disabled={!a.providers.includes(id)}
                          onClick={() => {
                            if (a.providers.includes(id))
                              location.assign("/api/auth/" + id + "/start");
                            else
                              msg(
                                t(
                                  "Connexion " +
                                    name +
                                    " non configurée sur ce serveur.",
                                  name +
                                    " sign-in is not configured on this server.",
                                ),
                              );
                          }}
                        >
                          <Icon size={18} />
                          {name}
                        </button>
                      ))}
                    </div>
                    <div className="or">
                      {t("ou par mot de passe", "or with password")}
                    </div>
                  </>
                )}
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
                    {(!u || mode === "disable") &&
                      t("(si activé)", "(if enabled)")}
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
                  <label>
                    {t(
                      "Pseudo du parrain (facultatif)",
                      "Sponsor username (optional)",
                    )}
                    <input
                      name="sponsor"
                      maxLength={60}
                      autoCapitalize="none"
                      autoComplete="off"
                    />
                  </label>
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
                  {busy && <Loader inline />}
                  {actions[mode]}
                </button>
                {mode === "login" ? (
                  <div className="loginLinks">
                    <button type="button" onClick={() => change("register")}>
                      {actions.register}
                    </button>
                    <button type="button" onClick={() => change("lost")}>
                      {t("Téléphone perdu ?", "Lost phone?")}
                    </button>
                    <button type="button" onClick={() => change("reset")}>
                      {t("Mot de passe oublié ?", "Forgot password?")}
                    </button>
                  </div>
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
            <Coffee />
          </section>
          <section>
            <h2>
              {t("Préférences", "Preferences")} {a.saving && <Loader inline />}
            </h2>
            <div className="prefRow">
              {t("Langue", "Language")}
              <Picker
                label={t("Langue", "Language")}
                items={["Français", "English"]}
                value={a.lang === "en" ? 1 : 0}
                change={(i) =>
                  a
                    .preferences(i ? "en" : "fr", a.theme)
                    .catch(() => msg(network))
                }
              />
            </div>
            <div className="prefRow">
              {t("Thème", "Theme")}
              <Picker
                label={t("Thème", "Theme")}
                items={[
                  t("Ivoire", "Ivory"),
                  t("Carbone", "Carbon"),
                  t("Système", "System"),
                ]}
                value={["light", "dark", "auto"].indexOf(a.theme)}
                change={(i) =>
                  a
                    .preferences(a.lang, ["light", "dark", "auto"][i])
                    .catch(() => msg(network))
                }
              />
            </div>
            {children}
          </section>
        </div>
      )}
    </>
  );
}
