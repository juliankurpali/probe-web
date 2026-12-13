import { BeatBar } from "../beats/BeatBar.tsx";
import { isUnlocked, useSession } from "../progress/store.ts";
import { BEAT_LABELS, sceneById } from "../scenes/index.ts";
import styles from "./SceneRunner.module.css";

export function SceneRunner() {
  const sceneId = useSession((s) => s.sceneId);
  const beat = useSession((s) => s.beat);
  const step = useSession((s) => s.step);
  const playing = useSession((s) => s.playing);
  const progress = useSession((s) => s.progress);
  const togglePlay = useSession((s) => s.togglePlay);
  const stepBy = useSession((s) => s.stepBy);
  const resetStage = useSession((s) => s.resetStage);
  const skipToEnd = useSession((s) => s.skipToEnd);
  const finishBeat = useSession((s) => s.finishBeat);
  const shiftBeat = useSession((s) => s.shiftBeat);
  const scene = sceneById(sceneId);
  const locked = !isUnlocked(progress, sceneId);
  const preview = locked && beat === "experiment";

  return (
    <section>
      <h1 className={styles.title}>
        Scene {scene.order}: {scene.title}
      </h1>
      <BeatBar />
      {preview ? (
        <p>This scene is locked. Experiment is a read-only preview.</p>
      ) : null}

      <div className={styles.layout}>
        <div>
          <div className={styles.live} aria-live="polite">
            <h2>{BEAT_LABELS[beat]}</h2>
            <p>
              This beat is empty. Scene content lands in a later phase. The stage
              has no trace yet.
            </p>
          </div>
          <div className={styles.bottom}>
            <button type="button" onClick={() => shiftBeat(-1)} disabled={beat === "understand"}>
              Previous beat
            </button>
            <button type="button" onClick={() => shiftBeat(1)} disabled={beat === "verify"}>
              Next beat
            </button>
            <button type="button" onClick={finishBeat}>
              Finish beat
            </button>
          </div>
        </div>
        <div>
          <div
            className={styles.stage}
            role="img"
            aria-label="Empty stage. No thread actions yet."
          >
            <p>Pick a step to start the run.</p>
            <p>
              Step {step}. {playing ? "Playing." : "Paused."} Playback has no
              actions until a scene program exists.
            </p>
          </div>
          <details>
            <summary>Text alternative</summary>
            <p>Empty stage. No trace snapshots.</p>
          </details>
          <div className={styles.controls}>
            <button type="button" onClick={togglePlay}>
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => stepBy(1)}>
              Step
            </button>
            <button type="button" onClick={resetStage}>
              Reset
            </button>
            <button type="button" onClick={skipToEnd}>
              Skip
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
