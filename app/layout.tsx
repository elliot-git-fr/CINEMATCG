import "@fontsource-variable/archivo";
import "@fontsource/bodoni-moda/400.css";
import "@fontsource/ibm-plex-mono/400.css";
import "../art/materials.css";
import "./studio.css";
export const metadata = {
  title: "Cinétype",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "64x64" },
    ],
    apple: "/apple-icon.png",
    other: { rel: "mask-icon", url: "/mask-icon.svg" },
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
