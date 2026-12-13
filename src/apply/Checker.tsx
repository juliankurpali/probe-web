import { buildTrace } from "../model/trace.ts";
import type { Program } from "../model/types.ts";
import { Counterexample } from "../viz/Counterexample.tsx";
import type { CheckResult } from "./check.ts";

export function Checker({
  result,
  program,
  onCheck,
}: {
  result: CheckResult | null;
  program: Program | undefined;
  onCheck: () => void;
}) {
  return (
    <div>
      <button type="button" onClick={onCheck}>
        Check my fix
      </button>
      {result ? <ResultPanel result={result} program={program} /> : null}
    </div>
  );
}

function ResultPanel({
  result,
  program,
}: {
  result: CheckResult;
  program: Program | undefined;
}) {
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
    <div>
      <p>
        Failed. Counterexample {result.counterexample}. {result.reason}
      </p>
      {program && result.witness ? (
        <Counterexample
          program={program}
          witness={result.witness}
          order={buildTrace(program, result.witness).order}
          step={0}
          failing
        />
      ) : null}
    </div>
  );
}
