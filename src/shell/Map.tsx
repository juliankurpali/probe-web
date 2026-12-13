import { SCENES, type SceneId } from "../scenes/index.ts";
import { sceneProgressOf } from "../progress/schema.ts";
import { isUnlocked, useSession } from "../progress/store.ts";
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
      <h1>Chapter map</h1>
      <p>
        The Java Memory Model in eight scenes. Scene 1 is open. Later scenes unlock after you pass
        Apply.
      </p>
      <ol className={styles.list}>
        {SCENES.map((scene, i) => {
          const locked = !isUnlocked(progress, scene.id);
          const complete = sceneProgressOf(progress, scene.id).applyPassed;
          const prevComplete = i === 0 ? true : sceneProgressOf(progress, SCENES[i - 1]!.id).applyPassed;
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
                  {String(scene.order).padStart(2, "0")}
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
                  Locked until you pass Apply on scene {scene.order - 1}. Open Experiment as a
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
}
