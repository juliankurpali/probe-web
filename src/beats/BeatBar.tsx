import { SceneIntro } from "../shell/SceneIntro.tsx";
import { topicForScene } from "../topics/index.ts";
import { useSession } from "../progress/store.ts";
import styles from "./BeatBar.module.css";

export function BeatBar() {
  const beat = useSession((s) => s.beat);
  const sceneId = useSession((s) => s.sceneId);
  const shiftBeat = useSession((s) => s.shiftBeat);
  const finishBeat = useSession((s) => s.finishBeat);
  const go = useSession((s) => s.go);
  const topic = topicForScene(sceneId);

  return (
    <footer className={styles.wrap}>
      {beat === "understand" ? <SceneIntro sceneId={sceneId} /> : null}
      <button type="button" className={styles.back} onClick={() => go({ screen: "topic-scenes", topicId: topic.id })}>
        Back to scenes
      </button>
      <div className={styles.nav}>
        <button type="button" onClick={() => shiftBeat(-1)} disabled={beat === "understand"}>
          Previous page
        </button>
        {beat === "verify" ? (
          <button type="button" className="primary" onClick={finishBeat}>
            Finish scene
          </button>
        ) : (
          <button type="button" className="primary" onClick={() => shiftBeat(1)}>
            Next page
          </button>
        )}
      </div>
    </footer>
  );
}