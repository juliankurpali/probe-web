import { effectiveMotion } from "../lib/reducedMotion.ts";
import { useSession } from "../progress/store.ts";
import { LostUpdateMark } from "../viz/LostUpdateMark.tsx";
import styles from "./Intro.module.css";

export function Intro({ asDialog = false }: { asDialog?: boolean }) {
  const go = useSession((s) => s.go);
  const setIntro = useSession((s) => s.setIntro);
  const motion = useSession((s) => s.progress.settings.motion);
  const reduced = effectiveMotion(motion) === "reduced";

  const start = () => {
    setIntro(false);
    go({ screen: "scene", sceneId: "01-lost-update", beat: "understand" });
  };

  const body = (
    <div className={styles.panel}>
      <h1 id="intro-title" className={styles.title}>
        Probe
      </h1>
      <p>
        You will see code fail, learn why, then fix it. The model shows what Java allows. It is a
        model, not the JVM.
      </p>
      <p>
        Eight scenes cover the Java Memory Model. Each scene has five beats: understand, visualize,
        experiment, apply, and verify.
      </p>
      <p>
        Progress stays on this device. Nothing is sent anywhere. You can export it from settings.
      </p>
      <p>
        <button type="button" className={styles.enter} onClick={start}>
          Start with scene 1
        </button>
      </p>
      <p>
        <button type="button" className={styles.link} onClick={() => go({ screen: "map" })}>
          Open the chapter map
        </button>
      </p>
    </div>
  );

  if (asDialog) {
    return (
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="intro-title">
        {body}
        <p>
          <button type="button" onClick={() => setIntro(false)}>
            Close intro
          </button>
        </p>
      </div>
    );
  }

  return (
    <section className={styles.screen}>
      <div className={styles.grid} aria-hidden="true" />
      <LostUpdateMark reduced={reduced} />
      {body}
    </section>
  );
}
