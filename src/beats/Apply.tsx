import { useState } from "react";
import {
  javaPreview,
  runChecker,
  type ApplyEdits,
  type CheckResult,
} from "../apply/check.ts";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { useSession } from "../progress/store.ts";

export function Apply({ scene }: { scene: SceneDef }) {
  const failCount = useSession((s) => s.failCount);
  const bumpFailCount = useSession((s) => s.bumpFailCount);
  const resetFailCount = useSession((s) => s.resetFailCount);
  const markApplyPassed = useSession((s) => s.markApplyPassed);
  const finishBeat = useSession((s) => s.finishBeat);
  const setStageView = useSession((s) => s.setStageView);
  const [edits, setEdits] = useState<ApplyEdits>({ field: "plain", synchronized: false });
  const [result, setResult] = useState<CheckResult | null>(null);
  const allowed = new Set(scene.meta.apply.allowedEdits);
  const preview = javaPreview(scene, edits);
  const start = scene.programs[scene.meta.apply.start];

  const check = () => {
    const r = runChecker(scene, edits);
    setResult(r);
    if (r.kind === "failed") {
      bumpFailCount();
      setStageView(r.programId, r.counterexample || "count=1", true);
    } else {
      resetFailCount();
      markApplyPassed();
      finishBeat();
      setStageView(r.programId, scene.meta.apply.accept.mustContain[0] ?? "", true);
    }
  };

  return (
    <div>
      <h2>Apply</h2>
      {copyForBeat(scene.copy, "apply")
        .split("\n\n")
        .map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}
      <fieldset>
        <legend>Edits</legend>
        {start
          ? start.actions.map((a) => (
              <p key={a.id}>
                {a.thread}: {a.kind}
                {a.kind === "read" || a.kind === "write" || a.kind === "cas" ? ` ${a.target}` : ""}
              </p>
            ))
          : null}
        <p>
          <label>
            Field{" "}
            <select
              value={edits.field}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "plain" || v === "volatile" || v === "atomic") {
                  setEdits((s) => ({ ...s, field: v }));
                }
              }}
            >
              <option value="plain">plain</option>
              {allowed.has("volatile") ? <option value="volatile">volatile</option> : null}
              {allowed.has("atomic") ? <option value="atomic">atomic</option> : null}
            </select>
          </label>
        </p>
        {allowed.has("synchronized") ? (
          <p>
            <label>
              <input
                type="checkbox"
                checked={edits.synchronized}
                onChange={(e) => setEdits((s) => ({ ...s, synchronized: e.target.checked }))}
              />{" "}
              synchronized
            </label>
          </p>
        ) : null}
      </fieldset>
      <pre>
        <code>{preview}</code>
      </pre>
      <button type="button" onClick={check}>
        Check my fix
      </button>
      {result ? <ResultPanel result={result} /> : null}
      {failCount >= 2
        ? scene.meta.apply.hints.map((h) => <p key={h.trigger}>{h.text}</p>)
        : null}
    </div>
  );
}

function ResultPanel({ result }: { result: CheckResult }) {
  if (result.kind === "passed") {
    return (
      <p>
        Passed. Fix: {result.fixId}
        {result.minimal ? ". This is a minimal fix." : ". This is an acceptable fix."}
      </p>
    );
  }
  if (result.kind === "passed-overlocked") {
    return (
      <p>
        Passed, over-locked. The tighter fix is {result.tighter}. {result.why}
      </p>
    );
  }
  return (
    <p>
      Failed. Counterexample {result.counterexample}. {result.reason}
    </p>
  );
}
