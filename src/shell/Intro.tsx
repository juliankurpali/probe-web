import { effectiveMotion } from "../lib/reducedMotion.ts";
import { useSession } from "../progress/store.ts";
import { LostUpdateMark } from "../viz/LostUpdateMark.tsx";
import styles from "./Intro.module.css";

export function Intro({ asDialog = false }: { asDialog?: boolean }) {
  const go = useSession((s) => s.go);
  const setIntro = useSession((s) => s.setIntro);
  const motion = useSession((s) => s.progress.settings.motion);
  const reduced = effectiveMotion(motion) === "reduced";

  const browseTopics = () => {
    setIntro(false);
    go({ screen: "map" });
  };

  const startScene1 = () => {
    setIntro(false);
    go({ screen: "scene", sceneId: "01-lost-update", beat: "understand" });
  };

  const body = (
    <div className={styles.panel}>
      <h1 id="intro-title" className={styles.title}>
        Probe
      </h1>
      <p>
        Probe teaches a few Java concurrency surprises you cannot settle by reading the code once.
        You guess an outcome, watch one run, then change the program until the bad outcome is gone.
      </p>
      <p>
        Start with shared memory: a lost increment, then a flag the other thread can miss. A second
        topic covers join. The model shows what Java allows. It is not the JVM.
      </p>
      <p>
        <button type="button" className={styles.enter} onClick={browseTopics}>
          Browse topics
        </button>
      </p>
      <p>
        <button type="button" className={styles.link} onClick={startScene1}>
          Start with scene 1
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
