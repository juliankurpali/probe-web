import { useSession } from "../progress/store.ts";
import type { SceneId } from "../scenes/index.ts";
import styles from "./SceneIntro.module.css";

export function SceneIntro({ sceneId }: { sceneId: SceneId }) {
  const markIntro = useSession((s) => s.markIntro);
  const replayStage = useSession((s) => s.replayStage);
  const resetStage = useSession((s) => s.resetStage);
  const setPictureOpen = useSession((s) => s.setPictureOpen);

  return (
    <p className={styles.row}>
      Guess first. The picture is below when you want it.{" "}
      <button
        type="button"
        onClick={() => {
          markIntro(sceneId, { seen: true, skipped: true });
          setPictureOpen(true);
          resetStage();
        }}
      >
        Skip intro
      </button>{" "}
      <button
        type="button"
        onClick={() => {
          markIntro(sceneId, { seen: true, skipped: false });
          setPictureOpen(true);
          replayStage();
        }}
      >
        Replay intro
      </button>
    </p>
  );
}