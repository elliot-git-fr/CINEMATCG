export const brand = "Cinétype";
export const palette = {
  Carbone: "#141414",
  Ivoire: "#F1EEE5",
  Argent: "#BFC3C7",
  Champagne: "#C3A46D",
  Ardoise: "#34383D",
};
export const series = [
  {
    name: "Original",
    base: "#111112",
    ink: palette.Ivoire,
    motif: "Diaphragme",
  },
  {
    name: "Science Fiction",
    base: "#07172e",
    ink: "#bedfff",
    motif: "Horizon des événements",
  },
  { name: "Horror", base: "#210609", ink: "#f0362e", motif: "Persistance" },
  { name: "Classics", base: palette.Ivoire, ink: "#986b28", motif: "Palais" },
  {
    name: "Animation",
    base: "#291535",
    ink: "#efc8ff",
    motif: "Décomposition du vol",
  },
  {
    name: "Cinéma français",
    base: "#d4e0ea",
    ink: "#153b7b",
    motif: "Nouvelle Vague",
  },
];
export const finishes = [
  "Standard",
  "Silver",
  "Gold",
  "Holo",
  "Full Art",
] as const;
export const collectibleFinishes = [...finishes, "Display"] as const;
export const materials = [
  "Papier mat",
  "Argenture",
  "Dorure",
  "Holographie",
  "Vernis sélectif",
  "Film métallisé",
];
