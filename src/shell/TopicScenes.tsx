import { sceneProgressOf } from "../progress/schema.ts";
import { isUnlocked, useSession } from "../progress/store.ts";
import type { SceneId } from "../scenes/index.ts";
import { playableScenesForTopic, scenesForTopic, topicById } from "../topics/index.ts";
import styles from "./TopicScenes.module.css";

export function TopicScenes() {
  const progress = useSession((s) => s.progress);
  const topicId = useSession((s) => s.topicId);
  const go = useSession((s) => s.go);
  const topic = topicById(topicId);
  const scenes = playableScenesForTopic(topic);
  const later = scenesForTopic(topic).length - scenes.length;

  const nextId = scenes.find(
    (sc) => isUnlocked(progress, sc.id) && !sceneProgressOf(progress, sc.id).applyPassed,
  )?.id;

  const open = (id: SceneId, locked: boolean) => {
    go({
      screen: "scene",
      sceneId: id,
      beat: locked ? "experiment" : "understand",
    });
  };

  return (
    <section className={styles.wrap} data-track={topicId}>
      <button type="button" className={styles.back} onClick={() => go({ screen: "map" })}>
        Back to topics
      </button>
      <h1>{topic.title}</h1>
      <p className={styles.lead}>{topic.summary}</p>
      {later > 0 ? (
        <p className={styles.lead}>
          {later} more {later === 1 ? "scene is" : "scenes are"} sketched and not playable yet.
        </p>
      ) : null}
      <ol className={styles.list}>
        {scenes.map((scene, sceneIndex) => {
          const locked = !isUnlocked(progress, scene.id);
          const complete = sceneProgressOf(progress, scene.id).applyPassed;
          const prevId = sceneIndex === 0 ? null : scenes[sceneIndex - 1]!.id;
          const prevComplete =
            prevId === null ? true : sceneProgressOf(progress, prevId).applyPassed;
          return (
            <li
              key={scene.id}
              className={styles.item}
              data-locked={locked}
              data-current={scene.id === nextId}
              data-complete={complete}
              data-edge={prevComplete && (complete || scene.id === nextId)}
            >
              <button
                type="button"
                className={styles.title}
                onClick={() => open(scene.id, locked)}
                aria-current={scene.id === nextId ? "step" : undefined}
              >
                <span className={styles.num}>{String(sceneIndex + 1).padStart(2, "0")}</span>
                {scene.title}
              </button>
              <p className={styles.canDo}>{scene.canDo}</p>
              {locked ? (
                <p className={styles.lock}>
                  Locked until you pass Apply on the previous scene in this track.
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}