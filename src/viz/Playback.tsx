import { useSession } from "../progress/store.ts";
import styles from "./Playback.module.css";

export function Playback({ nextThread }: { nextThread?: string | undefined }) {
  const playing = useSession((s) => s.playing);
  const step = useSession((s) => s.step);
  const togglePlay = useSession((s) => s.togglePlay);
  const stepBy = useSession((s) => s.stepBy);
  const resetStage = useSession((s) => s.resetStage);
  const skipToEnd = useSession((s) => s.skipToEnd);
  const replayStage = useSession((s) => s.replayStage);
  return (
    <div className={styles.bar}>
      <p>
        Step {step}
        <span className={styles.state}>{playing ? "Playing" : "Paused"}</span>
        {nextThread ? (
          <span className={styles.state}>Thread {nextThread} is next</span>
        ) : step > 0 ? (
          <span className={styles.state}>This run is finished</span>
        ) : null}
      </p>
      <div className={styles.row}>
        <button type="button" className={styles.step} data-thread={nextThread} onClick={() => stepBy(1)}>
          Step
        </button>
        <button type="button" aria-pressed={playing} onClick={togglePlay}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className={styles.quiet} onClick={resetStage}>
          Reset
        </button>
        <button type="button" className={styles.quiet} onClick={skipToEnd}>
          Skip
        </button>
        <button type="button" className={styles.quiet} onClick={replayStage}>
          Replay
        </button>
      </div>
    </div>
  );
}
