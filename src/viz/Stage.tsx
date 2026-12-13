import { useMemo, useRef, useState } from "react";
import { effectiveMotion } from "../lib/reducedMotion.ts";
import { buildHappensBefore } from "../model/happensBefore.ts";
import { buildTrace } from "../model/trace.ts";
import type { Program, Witness } from "../model/types.ts";
import { useSession } from "../progress/store.ts";
import { Counterexample } from "./Counterexample.tsx";
import { HbArrows } from "./HbArrows.tsx";
import { MemoryLedger } from "./MemoryLedger.tsx";
import { phraseForAction } from "./phrases.ts";
import { snapshotDescription, staleOnSnapshot } from "./stale.ts";
import { ThreadLanes } from "./ThreadLanes.tsx";
import styles from "./Stage.module.css";

export function Stage({
  program,
  witness,
  step,
  showPo = true,
  failOutcome,
}: {
  program: Program;
  witness: Witness;
  step: number;
  showPo?: boolean;
  failOutcome?: string | undefined;
}) {
  const trace = useMemo(() => buildTrace(program, witness), [program, witness]);
  const max = trace.snapshots.length - 1;
  const snap = trace.snapshots[Math.min(Math.max(step, 0), Math.max(max, 0))] ?? trace.snapshots[0];
  const stale = snap ? staleOnSnapshot(program, trace, snap) : [];
  const desc = snap ? snapshotDescription(program, trace, snap) : "Empty stage.";
  const [tab, setTab] = useState<"a" | "b" | "m">("a");
  const workers = program.threads.filter((t) => t !== "main");
  const a = workers[0] ?? "t1";
  const b = workers[1];
  const currentId = step > 0 ? trace.order[step - 1] : undefined;
  const done = new Set(trace.order.slice(0, step));
  const rel = buildHappensBefore(program, witness.syncOrder);
  const failing = Boolean(failOutcome && witness.outcome === failOutcome && step > 0);
  const currentAction = program.actions.find((a) => a.id === currentId);
  const lastWritten =
    currentAction && (currentAction.kind === "write" || currentAction.kind === "cas")
      ? currentAction.target
      : undefined;
  const bench = useRef<HTMLDivElement>(null);
  const motion = useSession((s) => s.progress.settings.motion);
  const reduced = effectiveMotion(motion) === "reduced";
  const flight =
    currentAction && (currentAction.kind === "read" || currentAction.kind === "write")
      ? currentAction.kind === "read"
        ? snap?.observed[currentAction.id]
        : snap?.memory[currentAction.target]
      : undefined;
  const moment = !currentAction
    ? "Two threads. One counter."
    : currentAction.kind === "start"
      ? `Main starts ${currentAction.child}.`
      : currentAction.kind === "join"
        ? `Main waits for ${currentAction.child}.`
        : phraseForAction(currentAction, snap?.observed ?? {});

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="tablist" aria-label="Lanes">
        <button type="button" role="tab" aria-selected={tab === "a"} onClick={() => setTab("a")}>
          Thread {a}
        </button>
        {b ? (
          <button type="button" role="tab" aria-selected={tab === "b"} onClick={() => setTab("b")}>
            Thread {b}
          </button>
        ) : null}
        <button type="button" role="tab" aria-selected={tab === "m"} onClick={() => setTab("m")}>
          Memory
        </button>
      </div>
      <div
        className={styles.stage}
        role="region"
        aria-label={desc}
        data-stale={stale.length > 0}
        data-fail={failing}
      >
        <div className={styles.bench} data-tab={tab} ref={bench}>
          <ThreadLanes
            program={program}
            currentId={currentId}
            done={done}
            tab={tab}
            snap={snap}
          />
          <MemoryLedger memory={snap?.memory ?? {}} stale={stale} lastWritten={lastWritten} />
          <HbArrows program={program} witness={witness} showPo={showPo} host={bench} tick={step} />
          {!reduced && flight !== undefined && currentAction ? (
            <span
              key={currentAction.id}
              className={styles.flight}
              data-kind={currentAction.kind}
              data-thread={currentAction.thread}
            >
              {flight}
            </span>
          ) : null}
        </div>
        <p className={styles.moment}>{moment}</p>
      </div>
      <details className={styles.schedule}>
        <summary>Steps in this run</summary>
        <Counterexample
          program={program}
          witness={witness}
          order={trace.order}
          step={step}
          failing={failing}
        />
      </details>
      <details>
        <summary>Text alternative</summary>
        <p>{desc}</p>
        <p>
          Happens-before edges: {rel.edges.length}. Cycle: {rel.hasCycle ? "yes" : "no"}.
        </p>
      </details>
    </div>
  );
}
