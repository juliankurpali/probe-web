import { useEffect, useState } from "react";
import { javaPreview } from "../apply/check.ts";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { useSession } from "../progress/store.ts";
import { JitPanel } from "../viz/JitPanel.tsx";
import panelStyles from "./BeatPanel.module.css";
import styles from "./Understand.module.css";

export function Understand({ scene }: { scene: SceneDef }) {
  const setStageView = useSession((s) => s.setStageView);
  const savePrediction = useSession((s) => s.savePrediction);
  const finishBeat = useSession((s) => s.finishBeat);
  const pred = scene.meta.predictions.find((p) => p.beat === "understand");
  const [choice, setChoice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const failOutcome = scene.meta.failOutcome;
  const copy = copyForBeat(scene.copy, "understand");
  const picked = pred?.candidates.find((c) => c.outcome === choice);

  useEffect(() => {
    setStageView(scene.meta.brokenProgram, failOutcome, true);
  }, [scene, failOutcome, setStageView]);

  return (
    <div className={panelStyles.panel}>
      <h2>Understand</h2>
      <p className={styles.ask}>{scene.meta.question}</p>
      <div className={panelStyles.prose}>
        {copy.split("\n\n").map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
      <p className={styles.codeLabel}>The program</p>
      <pre tabIndex={0}>
        <code>{javaPreview(scene, { field: "plain", synchronized: false })}</code>
      </pre>
      {scene.meta.id === "02-visibility" ? <JitPanel /> : null}
      {pred ? (
        <fieldset className={styles.predict}>
          <legend>{pred.prompt}</legend>
          <p className={styles.hint}>Choose one. You will see whether the model allows it.</p>
          {pred.candidates.map((c) => (
            <p key={c.outcome}>
              <label>
                <input
                  type="radio"
                  name={pred.id}
                  value={c.outcome}
                  checked={choice === c.outcome}
                  onChange={() => setChoice(c.outcome)}
                />{" "}
                {c.outcome}
              </label>
            </p>
          ))}
          <button
            type="button"
            className="primary"
            disabled={!choice}
            onClick={() => {
              if (!choice || !picked) return;
              setSaved(true);
              savePrediction(pred.id, [choice], picked.correct);
              finishBeat();
            }}
          >
            Save prediction
          </button>
        </fieldset>
      ) : null}
      {saved && picked ? (
        <p className={styles.why} data-ok={picked.correct}>
          {picked.correct ? "The model allows that." : "The model rules that out."} {picked.why}
        </p>
      ) : null}
      <details className={styles.more}>
        <summary>Where this comes from</summary>
        <p>
          <strong>{scene.story.title}.</strong> {scene.story.summary}
        </p>
        <p>{scene.story.takeaway}</p>
        {scene.story.sources.map((s) => (
          <p key={s.url}>
            {s.read ? <a href={s.url}>{s.label}</a> : <span>{s.label}</span>}
          </p>
        ))}
        <p>
          The model covers {scene.meta.modelCovers} It does not cover {scene.meta.modelDoesNot}
        </p>
      </details>
    </div>
  );
}