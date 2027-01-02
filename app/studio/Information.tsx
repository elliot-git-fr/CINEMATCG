import { useText } from "../../art/context";
import { Mark } from "../../art/Print";

export function Information() {
  const t = useText();
  const steps = [
    [
      t("Ouvrir", "Open"),
      t(
        "Choisissez un thème dans le magasin. Chaque booster contient cinq films différents. Les trois premiers boosters à l’unité de la journée sont gratuits.",
        "Pick a theme in the store. Each pack contains five different films. The first three individual packs each day are free.",
      ),
    ],
    [
      "Displays",
      t(
        "Un coffret réunit dix boosters du même thème avec 20 % de remise et une exclusive parmi quatre. Tes ouvertures gratuites sont conservées.",
        "Each box includes ten packs from one theme at 20% off and one of four exclusives. You keep your free packs.",
      ),
    ],
    [
      t("Collectionner", "Collect"),
      t(
        "Touchez un film pour voir ses variantes. Retournez une carte pour lire sa fiche. Sur l’accueil, choisissez trois coups de cœur à exposer.",
        "Select a film to see its variants. Flip a card to read about the film. Pick three favourites to display on your home page.",
      ),
    ],
    [
      t("Compléter", "Complete"),
      t(
        "Les missions et le recyclage des doubles rapportent des Frames. Utilisez-les pour ouvrir un booster ou choisir une carte manquante. Dans le magasin, l’illustration d’une Full Art se dévoile après l’achat.",
        "Earn Frames through missions and recycling duplicates. Spend them on packs or a specific missing card. In the store, Full Art illustrations are revealed after purchase.",
      ),
    ],
  ];
  return (
    <div className="aboutStudio">
      <section>
        <small>01　/　{t("Le principe", "How it works")}</small>
        <h2>
          {t("Un film, plusieurs regards.", "One film, many perspectives.")}
        </h2>
        {steps.map(([title, text]) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
      <section>
        <small>02　/　{t("En coulisses", "Behind the scenes")}</small>
        <h2>{t("Pourquoi Cinétype ?", "Why Cinétype?")}</h2>
        <p>
          {t(
            "J’aime les affiches qu’on reconnaît au premier coup d’œil. Une couleur, une silhouette, et le film nous revient. J’ai créé Cinétype pour retrouver ce plaisir en ouvrant un paquet de cartes.",
            "I love posters you recognise at a glance. A colour, a silhouette, and the film comes back to you. I built Cinétype to capture that feeling when you open a pack of cards.",
          )}
        </p>
        <p>
          {t(
            "L’intelligence artificielle m’aide à écrire le code et à explorer différentes pistes. Pour les cartes, je pars d’une question toute simple. Quelle image de ce film est restée en tête après la séance ? C’est ce souvenir qui guide mes choix, du cadrage à la finition.",
            "I use AI to help write code and explore ideas. For each card, I start with a simple question. Which image stayed with me after the credits rolled? That memory guides my choices, from the framing to the finish.",
          )}
        </p>
        <div className="studioSignature">
          <Mark /> Cinétype
        </div>
        <p className="creditLine">
          {t(
            "Images et données des films fournies par TMDB.",
            "Film images and data provided by TMDB.",
          )}{" "}
          {t(
            "Ce produit utilise l’API TMDB sans être approuvé ni certifié par TMDB.",
            "This product uses the TMDB API but is not endorsed or certified by TMDB.",
          )}
        </p>
      </section>
    </div>
  );
}
