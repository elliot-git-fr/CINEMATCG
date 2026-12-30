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
    base: "#09203e",
    ink: "#d9e8fd",
    motif: "Éclipse",
  },
  { name: "Horror", base: "#210609", ink: "#f0362e", motif: "Persistance" },
  { name: "Classics", base: palette.Ivoire, ink: "#986b28", motif: "Palais" },
  {
    name: "Animation",
    base: "#32195b",
    ink: "#ffedb9",
    motif: "Étoile filante",
  },
  {
    name: "Cinéma français",
    base: "#112e62",
    ink: "#fff1d5",
    motif: "Paris en pellicule",
  },
];
export const finishes = [
  "Standard",
  "Silver",
  "Gold",
  "Holo",
  "Full Art",
] as const;
export const materials = [
  "Papier mat",
  "Argenture",
  "Dorure",
  "Holographie",
  "Vernis sélectif",
  "Film métallisé",
];
