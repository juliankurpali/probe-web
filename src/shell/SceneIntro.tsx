import { useEffect } from "react";
import { effectiveMotion } from "../lib/reducedMotion.ts";
import { useSession } from "../progress/store.ts";
import type { SceneId } from "../scenes/index.ts";
import styles from "./SceneIntro.module.css";

export function SceneIntro({ sceneId }: { sceneId: SceneId }) {
  const intro = useSession((s) => s.progress.intros[sceneId]);
  const motion = useSession((s) => s.progress.settings.motion);
  const beat = useSession((s) => s.beat);
  const markIntro = useSession((s) => s.markIntro);
  const replayStage = useSession((s) => s.replayStage);
  const resetStage = useSession((s) => s.resetStage);
  const reduced = effectiveMotion(motion) === "reduced";

  useEffect(() => {
    if (beat !== "understand") return;
    if (intro?.seen) return;
    markIntro(sceneId, { seen: true, skipped: false });
    if (reduced) return;
    replayStage();
  }, [beat, intro?.seen, markIntro, reduced, replayStage, sceneId]);

  return (
    <p className={styles.row}>
      <button
        type="button"
        onClick={() => {
          markIntro(sceneId, { seen: true, skipped: true });
          resetStage();
        }}
      >
        Skip intro
      </button>{" "}
      <button
        type="button"
        onClick={() => {
          markIntro(sceneId, { seen: true, skipped: false });
          replayStage();
        }}
      >
        Replay intro
      </button>
    </p>
  );
}
