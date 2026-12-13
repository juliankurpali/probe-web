import { useMemo, useState } from "react";
import { buildHappensBefore, programOrderEdges } from "../model/happensBefore.ts";
import { buildTrace, type Snapshot } from "../model/trace.ts";
import type { Action, Program, Witness } from "../model/types.ts";
import { snapshotDescription, staleOnSnapshot } from "./stale.ts";
import styles from "./Stage.module.css";

export function Stage({
  program,
  witness,
  step,
  showPo = true,
}: {
  program: Program;
  witness: Witness;
  step: number;
  showPo?: boolean;
}) {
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
  const po = showPo ? programOrderEdges(program) : [];
  const rel = buildHappensBefore(program, witness.syncOrder);

  return (
    <div>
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
      <div className={styles.stage} role="img" aria-label={desc} data-stale={stale.length > 0}>
        <div className={styles.grid} data-tab={tab}>
          <Lane
            program={program}
            thread={a}
            currentId={currentId}
            done={done}
            po={po}
            pane="a"
            snap={snap}
          />
          {b ? (
            <Lane
              program={program}
              thread={b}
              currentId={currentId}
              done={done}
              po={po}
              pane="b"
              snap={snap}
            />
          ) : (
            <div className={`${styles.lane} pane-b`}>
              <p>Main thread actions sit in the text alternative.</p>
            </div>
          )}
          <div className={`${styles.memory} pane-m`}>
            <p>Memory</p>
            {Object.entries(snap?.memory ?? {}).map(([k, v]) => (
              <div key={k} className={styles.cell} data-stale={stale.includes(k)}>
                {stale.includes(k) ? (
                  <span className={styles.mark} aria-hidden="true" />
                ) : null}
                {k} = {v}
                {stale.includes(k) ? " (stale read)" : ""}
              </div>
            ))}
          </div>
        </div>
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

function Lane({
  program,
  thread,
  currentId,
  done,
  po,
  pane,
  snap,
}: {
  program: Program;
  thread: string;
  currentId: string | undefined;
  done: Set<string>;
  po: { from: string; to: string }[];
  pane: string;
  snap: Snapshot | undefined;
}) {
  const actions = program.actions.filter((a) => a.thread === thread);
  return (
    <div className={`${styles.lane} pane-${pane}`} data-thread={thread}>
      <p>Thread {thread}</p>
      {actions.map((action) => (
        <div
          key={action.id}
          className={styles.block}
          data-current={action.id === currentId}
          data-done={done.has(action.id) && action.id !== currentId}
        >
          {label(action, snap)}
          {po.some((e) => e.from === action.id) ? <div className={styles.po}>program order ↓</div> : null}
        </div>
      ))}
    </div>
  );
}

function label(action: Action, snap: Snapshot | undefined): string {
  const seen = snap?.observed[action.id];
  switch (action.kind) {
    case "read":
      return seen === undefined ? `read ${action.target}` : `read ${action.target} = ${seen}`;
    case "write":
      return `write ${action.target}`;
    case "cas":
      return `atomic ${action.target}`;
    case "print":
      return `print ${action.label}`;
    case "lock":
      return `lock ${action.monitor}`;
    case "unlock":
      return `unlock ${action.monitor}`;
    case "start":
      return `start ${action.child}`;
    case "join":
      return `join ${action.child}`;
  }
}
