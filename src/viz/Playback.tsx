import { useSession } from "../progress/store.ts";
import styles from "./Playback.module.css";

export function Playback() {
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
        Step {step}. {playing ? "Playing." : "Paused."}
      </p>
      <div className={styles.row}>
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
        <button type="button" onClick={replayStage}>
          Replay
        </button>
      </div>
    </div>
  );
}
