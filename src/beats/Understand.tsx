import { useEffect, useState } from "react";
import { javaPreview } from "../apply/check.ts";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { useSession } from "../progress/store.ts";
import { JitPanel } from "../viz/JitPanel.tsx";
import panelStyles from "./BeatPanel.module.css";

export function Understand({ scene }: { scene: SceneDef }) {
  const step = useSession((s) => s.step);
  const setStageView = useSession((s) => s.setStageView);
  const savePrediction = useSession((s) => s.savePrediction);
  const finishBeat = useSession((s) => s.finishBeat);
  const pred = scene.meta.predictions.find((p) => p.beat === "understand");
  const [choice, setChoice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const failOutcome = scene.meta.failOutcome;
  const copy = copyForBeat(scene.copy, "understand");
  const picked = pred?.candidates.find((c) => c.outcome === choice);
  const reveal = saved && step > 0;

  useEffect(() => {
    setStageView(scene.meta.brokenProgram, failOutcome, true);
  }, [scene, failOutcome, setStageView]);

  return (
    <div className={panelStyles.panel}>
      <h2>Understand</h2>
      <p>{scene.meta.question}</p>
      <div className={panelStyles.prose}>
        {copy.split("\n\n").map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}
      </div>
      <pre tabIndex={0}>
        <code>{javaPreview(scene, { field: "plain", synchronized: false })}</code>
      </pre>
      <p>
        <strong>{scene.story.title}.</strong> {scene.story.summary}
      </p>
      {scene.story.sources.map((s) => (
        <p key={s.url}>
          {s.read ? <a href={s.url}>{s.label}</a> : <span>TODO unread source: {s.label}</span>}
        </p>
      ))}
      <p>
        What this model covers: {scene.meta.modelCovers} What it does not: {scene.meta.modelDoesNot}
      </p>
      {scene.meta.id === "02-visibility" ? <JitPanel /> : null}
      {pred ? (
        <fieldset>
          <legend>{pred.prompt}</legend>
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
      {reveal && picked ? (
        <p>
          {picked.correct ? "That outcome is allowed." : "The model rules that out."} {picked.why}
        </p>
      ) : saved ? (
        <p>Your guess is saved. Play the failing run, then read why.</p>
      ) : null}
    </div>
  );
}
