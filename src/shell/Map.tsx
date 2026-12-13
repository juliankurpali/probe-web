import { sceneProgressOf } from "../progress/schema.ts";
import { isUnlocked, useSession } from "../progress/store.ts";
import { SCENES, type SceneId } from "../scenes/index.ts";
import { activeTopics, plannedTopics, scenesForTopic } from "../topics/index.ts";
import styles from "./Map.module.css";

export function Map() {
  const progress = useSession((s) => s.progress);
  const go = useSession((s) => s.go);

  const nextId = SCENES.find(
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
    <section className={styles.wrap}>
      <header className={styles.hero}>
        <h1>Chapter map</h1>
        <p>
          Probe groups hands-on labs into tracks. Each scene runs the same five beats: understand,
          visualize, experiment, apply, and verify. Scene 1 is open; later scenes unlock after you
          pass Apply on the previous one.
        </p>
      </header>

      {activeTopics().map((topic) => {
        const scenes = scenesForTopic(topic);
        return (
          <section key={topic.id} className={styles.track} data-track={topic.id}>
            <div className={styles.trackHead}>
              <h2>{topic.title}</h2>
              <p>{topic.summary}</p>
            </div>
            <ol className={styles.list}>
              {scenes.map((scene, sceneIndex) => {
                const i = SCENES.findIndex((s) => s.id === scene.id);
                const locked = !isUnlocked(progress, scene.id);
                const complete = sceneProgressOf(progress, scene.id).applyPassed;
                const prevComplete =
                  i === 0 ? true : sceneProgressOf(progress, SCENES[i - 1]!.id).applyPassed;
                return (
                  <li
                    key={scene.id}
                    className={styles.item}
                    data-locked={locked}
                    data-current={scene.id === nextId}
                    data-complete={complete}
                    data-edge={prevComplete && (complete || scene.id === nextId)}
                    data-sketch={scene.id}
                  >
                    <span className={styles.spine} aria-hidden="true" />
                    <div className={styles.row}>
                      <span className={styles.num} aria-hidden="true">
                        {String(sceneIndex + 1).padStart(2, "0")}
                      </span>
                      <span className={styles.mark} aria-hidden="true" />
                      <button
                        type="button"
                        className={styles.title}
                        onClick={() => open(scene.id, locked)}
                        aria-current={scene.id === nextId ? "step" : undefined}
                      >
                        {scene.title}
                      </button>
                    </div>
                    <p className={styles.canDo}>{scene.canDo}</p>
                    {locked ? (
                      <p className={styles.lockNote}>
                        Locked until you pass Apply on scene {sceneIndex}. Open Experiment as a
                        preview.
                      </p>
                    ) : null}
                    <span className={styles.sketch} aria-hidden="true" />
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {plannedTopics().length > 0 ? (
        <section className={styles.future} aria-labelledby="future-tracks">
          <h2 id="future-tracks">Later tracks</h2>
          <p className={styles.futureNote}>
            These will use the same stage and progress shell. They are placeholders until their
            scenes ship.
          </p>
          <ul className={styles.plannedList}>
            {plannedTopics().map((topic) => (
              <li key={topic.id} className={styles.planned} data-track={topic.id}>
                <p className={styles.plannedTitle}>{topic.title}</p>
                <p>{topic.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}