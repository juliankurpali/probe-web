import { BEAT_LABELS, BEATS } from "../scenes/index.ts";
import { beatState } from "../progress/schema.ts";
import { useSession } from "../progress/store.ts";
import styles from "./BeatBar.module.css";

export function BeatBar() {
  const beat = useSession((s) => s.beat);
  const sceneId = useSession((s) => s.sceneId);
  const progress = useSession((s) => s.progress);
  const setBeat = useSession((s) => s.setBeat);
  const experiment = beatState(progress, sceneId, "experiment");

  return (
    <nav aria-label="Beats" className={styles.bar}>
      {BEATS.map((id) => {
        const state = beatState(progress, sceneId, id);
        return (
          <button
            key={id}
            type="button"
            className={styles.beat}
            data-current={id === beat}
            data-done={state === "done"}
            aria-current={id === beat ? "true" : undefined}
            onClick={() => setBeat(id)}
          >
            <span className={styles.dot} aria-hidden="true" />
            {BEAT_LABELS[id]}
          </button>
        );
      })}
      {(beat === "apply" || beat === "verify") && experiment !== "done" && experiment !== "seen" ? (
        <p className={styles.note}>
          You can start here. Experiment shows the failure in detail if you want it first.
        </p>
      ) : null}
    </nav>
  );
}
