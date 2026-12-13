import { useState } from "react";
import { producesTarget, type ApplyEdits } from "../apply/check.ts";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { useSession } from "../progress/store.ts";
import panelStyles from "./BeatPanel.module.css";

export function Verify({ scene }: { scene: SceneDef }) {
  const savePrediction = useSession((s) => s.savePrediction);
  const markBreakIt = useSession((s) => s.markBreakIt);
  const setSelfAssessment = useSession((s) => s.setSelfAssessment);
  const finishBeat = useSession((s) => s.finishBeat);
  const pred = scene.meta.predictions.find((p) => p.beat === "verify");
  const [picked, setPicked] = useState<string[]>([]);
  const [graded, setGraded] = useState(false);
  const [breakEdits, setBreakEdits] = useState<ApplyEdits>(
    scene.meta.id === "01-lost-update"
      ? { field: "atomic", synchronized: false }
      : { field: "volatile", synchronized: false },
  );
  const [broke, setBroke] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const grade = () => {
    if (!pred) return;
    const correct = pred.candidates.filter((c) => c.correct).map((c) => c.outcome);
    const ok = correct.length === picked.length && correct.every((c) => picked.includes(c));
    savePrediction(pred.id, picked, ok);
    setGraded(true);
  };

  const tryBreak = () => {
    const target = scene.meta.verify.breakIt.target;
    if (producesTarget(scene, breakEdits, target)) {
      setBroke("That change produces the target outcome.");
      markBreakIt();
      return;
    }
    setBroke("The model does not produce the target with that change.");
  };

  return (
    <div className={panelStyles.panel}>
      <h2>Verify</h2>
      <p>Two checks. First, which endings are still allowed. Then, put the bug back on purpose.</p>
      <div className={panelStyles.prose}>
        {copyForBeat(scene.copy, "verify")
          .split("\n\n")
          .map((p) => (
            <p key={p.slice(0, 32)}>{p}</p>
          ))}
      </div>
      {pred ? (
        <fieldset>
          <legend>{pred.prompt}</legend>
          {pred.candidates.map((c) => (
            <p key={c.outcome}>
              <label>
                <input
                  type="checkbox"
                  checked={picked.includes(c.outcome)}
                  onChange={() =>
                    setPicked((s) =>
                      s.includes(c.outcome) ? s.filter((x) => x !== c.outcome) : [...s, c.outcome],
                    )
                  }
                />{" "}
                {c.outcome}
              </label>
            </p>
          ))}
          <button type="button" onClick={grade}>
            Check my prediction
          </button>
        </fieldset>
      ) : null}
      {graded && pred
        ? pred.candidates.map((c) => (
            <p key={c.outcome}>
              {c.outcome}: {c.correct ? "allowed" : "not produced"}. {c.why}
            </p>
          ))
        : null}

      <h3>Break it</h3>
      <p>Start from the correct program. Cause {scene.meta.verify.breakIt.target}.</p>
      <p>
        <label>
          Field{" "}
          <select
            value={breakEdits.field}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "plain" || v === "volatile" || v === "atomic") {
                setBreakEdits((s) => ({ ...s, field: v }));
              }
            }}
          >
            <option value="plain">plain</option>
            <option value="volatile">volatile</option>
            {scene.meta.id === "01-lost-update" ? <option value="atomic">atomic</option> : null}
          </select>
        </label>
      </p>
      <button type="button" onClick={tryBreak}>
        Cause the bug
      </button>
      {broke ? <p>{broke}</p> : null}
      {broke?.includes("produces") ? (
        <>
          <p>
            <label>
              Why did that work?
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
            </label>
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmittedNote(true);
              finishBeat();
            }}
          >
            Save explanation
          </button>
        </>
      ) : null}
      {submittedNote ? (
        <>
          <p>{scene.meta.verify.breakIt.explanation}</p>
          <p>
            Did your explanation match?
            <button type="button" onClick={() => setSelfAssessment("matched")}>
              Mark as matched
            </button>
            <button type="button" onClick={() => setSelfAssessment("partly")}>
              Mark as partly
            </button>
            <button type="button" onClick={() => setSelfAssessment("missed")}>
              Mark as missed
            </button>
          </p>
        </>
      ) : null}
    </div>
  );
}
