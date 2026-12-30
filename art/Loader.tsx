"use client";
import { Mark } from "./Print";
import { useText } from "./context";
import "./loader.css";

export function Loader({ inline = false }: { inline?: boolean }) {
  const t = useText();
  return (
    <span
      className={inline ? "ctLoader inlineLoader" : "ctLoader"}
      role="status"
      aria-label={t("Chargement", "Loading")}
    >
      <Mark />
    </span>
  );
}
