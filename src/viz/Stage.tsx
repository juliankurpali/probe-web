import { useMemo, useRef, useState } from "react";
import { buildHappensBefore } from "../model/happensBefore.ts";
import { buildTrace } from "../model/trace.ts";
import type { Program, Witness } from "../model/types.ts";
import { useSession } from "../progress/store.ts";
import { Counterexample } from "./Counterexample.tsx";
import { HbArrows } from "./HbArrows.tsx";
import { MemoryLedger } from "./MemoryLedger.tsx";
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
  const playing = useSession((s) => s.playing);
  const trace = useMemo(() => buildTrace(program, witness), [program, witness]);
  const max = trace.snapshots.length - 1;
  const snap = trace.snapshots[Math.min(Math.max(step, 0), max)] ?? trace.snapshots[0];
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
  const led = playing ? "play" : step >= max && max > 0 ? "done" : "pause";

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
        <div className={styles.bezel}>
          <span className={styles.led} data-on={led} aria-hidden="true" />
          {playing ? "Playing" : step >= max && max > 0 ? "Finished" : "Ready"}
        </div>
        <ul className={styles.legend}>
          <li>
            <span className={styles.la} /> T1
          </li>
          <li>
            <span className={styles.lb} /> T2
          </li>
          <li>
            <span className={styles.lm} /> memory
          </li>
          <li>
            <span className={styles.ls} /> stale
          </li>
          <li>
            <span className={styles.lh} /> happens-before
          </li>
        </ul>
        <div className={styles.bench} data-tab={tab} ref={bench}>
          <ThreadLanes
            program={program}
            witness={witness}
            currentId={currentId}
            done={done}
            tab={tab}
            snap={snap}
          />
          <MemoryLedger memory={snap?.memory ?? {}} stale={stale} lastWritten={lastWritten} />
          <HbArrows program={program} witness={witness} showPo={showPo} host={bench} tick={step} />
        </div>
        <Counterexample
          program={program}
          witness={witness}
          order={trace.order}
          step={step}
          failing={failing}
        />
        <p className={styles.caption}>{desc}</p>
      </div>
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
