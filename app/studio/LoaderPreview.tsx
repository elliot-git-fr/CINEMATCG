import { useEffect, useState } from "react";
import { LuPause, LuPlay } from "react-icons/lu";
import { Mark } from "../../art/Print";
import { useText } from "../../art/context";
import "../../art/loader.css";

export function LoaderPreview() {
  const t = useText();
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return (
    <section
      className="loaderPreview"
      aria-label={t("Animation du logo", "Logo animation")}
    >
      <div className="loaderStage">
        <span className="ctLoader" data-playing={playing} aria-hidden="true">
          <Mark />
        </span>
      </div>
      <div className="loaderControls">
        <small>{t("Lecture en boucle", "Loop playback")}</small>
        <button className="solid" onClick={() => setPlaying(!playing)}>
          {playing ? <LuPause aria-hidden /> : <LuPlay aria-hidden />}
          {playing ? t("Pause", "Pause") : t("Lecture", "Play")}
        </button>
      </div>
    </section>
  );
}
