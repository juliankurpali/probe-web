import { BEAT_LABELS, BEATS } from "../scenes/index.ts";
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
  const index = BEATS.indexOf(beat);
  const topic = topicForScene(sceneId);

  return (
    <footer className={styles.wrap}>
      <p className={styles.meta}>
        <span className={styles.topic}>{topic.title}</span>
        <span aria-hidden="true">
          {" "}
          · Page {index + 1} of {BEATS.length} · {BEAT_LABELS[beat]}
        </span>
      </p>
      {beat === "understand" ? <SceneIntro sceneId={sceneId} /> : null}
      <button type="button" onClick={() => go({ screen: "topic-scenes", topicId: topic.id })}>
        Back to scenes
      </button>
      <div className={styles.nav}>
        <button type="button" onClick={() => shiftBeat(-1)} disabled={beat === "understand"}>
          Previous page
        </button>
        {beat === "verify" ? (
          <button type="button" className={styles.next} onClick={finishBeat}>
            Finish scene
          </button>
        ) : (
          <button type="button" className={styles.next} onClick={() => shiftBeat(1)}>
            Next page
          </button>
        )}
      </div>
    </footer>
  );
}