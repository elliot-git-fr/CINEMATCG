"use client";
import { bonusTier } from "../../data/display";
import { offers } from "../../data/economy";
import { Contacts } from "./Contacts";
import { Frame } from "../../art/Frame";
import { Store } from "./Store";
import { Mission } from "./Mission";
import dynamic from "next/dynamic";
import { Displays } from "./Displays";
import type { ShopTarget } from "./Store";
import { DrawContext, English, useText } from "../../art/context";
import { useAccount, Profile } from "./account";
import { Library, Slide } from "./Library";
import { usePageReady } from "./usePageReady";
import { Nav } from "./Nav";
import { useState, useEffect } from "react";
import { brand, series } from "../../art/tokens";
import { Loader } from "../../art/Loader";
import { Mark } from "../../art/Print";
import { PackInfo, Showcase } from "./CollectionTools";
import { Opening } from "../../art/Opening";
import { Inspect } from "../../art/Inspect";
import { Booster } from "../../art/Booster";

import { type Film, type Config } from "../../data/model";
const Identity = dynamic(() => import("./Identity"), {
  loading: () => <Loader inline />,
});
function titles(en: boolean): Record<number, string> {
  return {
    1: en ? "Store" : "Magasin",
    6: en ? "Home" : "Accueil",
    7: "Collection",
    8: en ? "Profile" : "Profil",
    10: "Mission",
  };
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
    [mode, set] = useState(0);
  const [target, focusItem] = useState<ShopTarget>();
  useEffect(() => {
    if (new URLSearchParams(location.search).has("auth")) go(8);
  }, []);
  const [shop, setShop] = useState(0);
  const pack = tab === 1 && shop === 0;
  const { main, ready } = usePageReady(tab, a.ready || a.issue);
  const rewards = a.ready && a.goals.available > 0;

  function change(i: number) {
    focusItem(undefined);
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
                {[6, 1, 7, 10, 8].map((i) => (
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
                    aria-pressed={tab === i}
                    onClick={() => {
                      if (i === 7) setFilter(-1);
                      change(i);
                    }}
                  >
                    {tabs[i]}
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
            {tab !== 6 && tab !== 8 && (
              <div className="toolbar">
                <h1>{tabs[tab]}</h1>
                {tab === 1 && (
                  <div className="shopTabs">
                    <Slide
                      items={[
                        en ? "Packs" : "Boosters",
                        t("Cartes", "Cards"),
                        "Displays",
                      ]}
                      value={shop}
                      select={(i) => {
                        focusItem(undefined);
                        setShop(i);
                      }}
                    />
                  </div>
                )}
                {tab === 1 && (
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
                visitStore={(target) => {
                  change(1);
                  focusItem(target);
                  setShop(target.finish === bonusTier ? 2 : 1);
                  window.scrollTo(0, 0);
                }}
                filter={filter}
                setFilter={setFilter}
              />
            )}
            {tab === 8 && (
              <Profile
                identity={
                  a.user?.atelier && (
                    <Identity
                      films={films}
                      config={config}
                      error={error}
                      en={en}
                    />
                  )
                }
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

            {tab === 1 && (
              <div className="marketHeading">
                <h2>
                  {pack
                    ? t("Boosters disponibles", "Available packs")
                    : shop === 2
                      ? t("Coffrets exclusifs", "Exclusive boxes")
                      : t("Cartes manquantes", "Missing cards")}
                </h2>
                <Frame amount={a.wallet.balance} />
              </div>
            )}
            {tab === 1 && shop === 1 && (
              <Store
                target={target}
                back={mode === 1}
                a={a}
                films={films}
                config={config}
              />
            )}
            {pack && (
              <div className="grid objects series">
                {series.map((s, i) => {
                  return (
                    <Opening
                      key={s.name}
                      index={i}
                      films={films}
                      config={config}
                      trigger={(onOpenPack) => (
                        <Inspect
                          key={s.name}
                          booster
                          onOpenPack={onOpenPack}
                          action={<PackInfo a={a} films={films} index={i} />}
                          label={s.name}
                          caption={offers[i].price + " Frames"}
                          initial={mode === 1}
                          render={(back) => <Booster index={i} back={back} />}
                        />
                      )}
                    />
                  );
                })}
              </div>
            )}
            {tab === 1 && shop === 2 && (
              <Displays
                back={mode === 1}
                films={films}
                config={config}
                selected={target?.series}
              />
            )}
          </main>
        </div>
      </DrawContext.Provider>
    </English.Provider>
  );
}
