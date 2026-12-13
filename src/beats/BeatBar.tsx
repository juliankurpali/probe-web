import { BEAT_LABELS, BEATS } from "../scenes/index.ts";
import { beatState } from "../progress/schema.ts";
import { useSession } from "../progress/store.ts";
import { SceneIntro } from "../shell/SceneIntro.tsx";
import { BEAT_VERBS } from "./meta.ts";
import styles from "./BeatBar.module.css";

export function BeatBar() {
  const beat = useSession((s) => s.beat);
  const sceneId = useSession((s) => s.sceneId);
  const progress = useSession((s) => s.progress);
  const setBeat = useSession((s) => s.setBeat);
  const shiftBeat = useSession((s) => s.shiftBeat);
  const finishBeat = useSession((s) => s.finishBeat);
  const experiment = beatState(progress, sceneId, "experiment");
  const currentIndex = BEATS.indexOf(beat);
  const spinePct =
    BEATS.length > 1 ? (currentIndex / (BEATS.length - 1)) * 100 : 0;

  return (
    <div className={styles.wrap}>
      <nav aria-label="Scene beats" className={styles.rail}>
        <div className={styles.spine} aria-hidden="true">
          <span className={styles.spineFill} style={{ width: `${spinePct}%` }} />
        </div>
        <ol className={styles.steps}>
          {BEATS.map((id, i) => {
            const state = beatState(progress, sceneId, id);
            const current = id === beat;
            const past = i < currentIndex || state === "done";
            return (
              <li key={id} className={styles.step} data-past={past}>
                <button
                  type="button"
                  className={styles.slot}
                  data-current={current}
                  data-done={state === "done"}
                  aria-current={current ? "step" : undefined}
                  onClick={() => setBeat(id)}
                >
                  <span className={styles.idx} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={styles.name}>{BEAT_LABELS[id]}</span>
                  <span className={styles.verb} aria-hidden="true">
                    {BEAT_VERBS[id]}
                  </span>
                  <span className={styles.led} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
        {(beat === "apply" || beat === "verify") && experiment !== "done" && experiment !== "seen" ? (
          <p className={styles.note}>
            You can start here. Experiment shows the failure in detail if you want it first.
          </p>
        ) : null}
      </nav>

      <div className={styles.tools}>
        {beat === "understand" ? <SceneIntro sceneId={sceneId} /> : null}
        <div className={styles.beatNav}>
          <button type="button" onClick={() => shiftBeat(-1)} disabled={beat === "understand"}>
            Previous beat
          </button>
          <button type="button" onClick={() => shiftBeat(1)} disabled={beat === "verify"}>
            Next beat
          </button>
          <button type="button" className={styles.finish} onClick={finishBeat}>
            Finish beat
          </button>
        </div>
      </div>
    </div>
  );
}