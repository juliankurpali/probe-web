import { useMemo, useState } from "react";
import { Checker } from "../apply/Checker.tsx";
import { JavaPreview } from "../apply/JavaPreview.tsx";
import { ProgramEditor } from "../apply/ProgramEditor.tsx";
import { runChecker, type CheckResult } from "../apply/check.ts";
import { editsFromRows, initialRows } from "../apply/rows.ts";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { beatState, useSession } from "../progress/store.ts";
import type { SceneId } from "../scenes/index.ts";
import panelStyles from "./BeatPanel.module.css";

export function Apply({ scene }: { scene: SceneDef }) {
  const failCount = useSession((s) => s.failCount);
  const bumpFailCount = useSession((s) => s.bumpFailCount);
  const resetFailCount = useSession((s) => s.resetFailCount);
  const markApplyPassed = useSession((s) => s.markApplyPassed);
  const finishBeat = useSession((s) => s.finishBeat);
  const setStageView = useSession((s) => s.setStageView);
  const progress = useSession((s) => s.progress);
  const start = scene.programs[scene.meta.apply.start];
  const [rows, setRows] = useState(() => (start ? initialRows(start) : []));
  const [joinFirst, setJoinFirst] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const allowed = useMemo(() => new Set(scene.meta.apply.allowedEdits), [scene]);
  const edits =
    scene.meta.id === "09-join-read"
      ? { field: "plain" as const, synchronized: joinFirst }
      : start
        ? editsFromRows(rows, start, allowed)
        : { field: "plain" as const, synchronized: false };
  const skippedExperiment = beatState(progress, scene.meta.id as SceneId, "experiment") === null;

  const check = () => {
    const r = runChecker(scene, edits);
    setResult(r);
    if (r.kind === "failed") {
      bumpFailCount();
      setStageView(r.programId, r.counterexample || scene.meta.failOutcome, true);
    } else {
      resetFailCount();
      markApplyPassed();
      finishBeat();
      setStageView(r.programId, scene.meta.apply.accept.mustContain[0] ?? "", true);
    }
  };

  return (
    <div className={panelStyles.panel}>
      <h2>Apply</h2>
      <p>Change the program, then check it. A pass means the bad ending is gone and a good ending remains.</p>
      {skippedExperiment ? (
        <p>You can start here. Experiment shows the failure in detail if you want it first.</p>
      ) : null}
      <div className={panelStyles.prose}>
        {copyForBeat(scene.copy, "apply")
          .split("\n\n")
          .map((p) => (
            <p key={p.slice(0, 32)}>{p}</p>
          ))}
      </div>
      {scene.meta.id === "09-join-read" ? (
        <p>
          <label>
            <input
              type="checkbox"
              checked={joinFirst}
              onChange={(e) => setJoinFirst(e.target.checked)}
            />{" "}
            Join the child before main reads value
          </label>
        </p>
      ) : start ? (
        <ProgramEditor program={start} rows={rows} allowed={allowed} onChange={setRows} />
      ) : (
        <p>This scene has no start program.</p>
      )}
      <JavaPreview scene={scene} edits={edits} />
      <Checker result={result} program={scene.programs[result?.programId ?? ""]} onCheck={check} />
      {failCount >= 2
        ? scene.meta.apply.hints.map((h) => <p key={h.trigger}>{h.text}</p>)
        : null}
    </div>
  );
}
