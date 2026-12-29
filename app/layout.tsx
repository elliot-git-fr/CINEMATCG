import "@fontsource-variable/archivo";
import "@fontsource/bodoni-moda/400.css";
import "@fontsource/ibm-plex-mono/400.css";
import "../art/materials.css";
import "./studio.css";
export const metadata = { title: "CinemaTCG — Studio" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
