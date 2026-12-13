import type { Action, Program, Witness } from "../model/types.ts";
import type { Snapshot } from "../model/trace.ts";
import { lastSeenLine } from "./CacheLanes.tsx";
import styles from "./ThreadLanes.module.css";

export function ThreadLanes({
  program,
  witness,
  currentId,
  done,
  tab,
  snap,
}: {
  program: Program;
  witness: Witness;
  currentId: string | undefined;
  done: Set<string>;
  tab: "a" | "b" | "m";
  snap: Snapshot | undefined;
}) {
  const workers = program.threads.filter((t) => t !== "main");
  const a = workers[0] ?? "t1";
  const b = workers[1];
  return (
    <div className={styles.row} data-lanes="true" data-tab={tab}>
      <Lane
        program={program}
        witness={witness}
        thread={a}
        currentId={currentId}
        done={done}
        pane="a"
        snap={snap}
      />
      {b ? (
        <Lane
          program={program}
          witness={witness}
          thread={b}
          currentId={currentId}
          done={done}
          pane="b"
          snap={snap}
        />
      ) : (
        <div className={styles.lane} data-pane="b">
          <p>Main thread actions sit in the text alternative.</p>
        </div>
      )}
    </div>
  );
}

function Lane({
  program,
  witness,
  thread,
  currentId,
  done,
  pane,
  snap,
}: {
  program: Program;
  witness: Witness;
  thread: string;
  currentId: string | undefined;
  done: Set<string>;
  pane: string;
  snap: Snapshot | undefined;
}) {
  const actions = program.actions.filter((a) => a.thread === thread);
  const observed = snap?.observed ?? {};
  return (
    <div className={styles.lane} data-pane={pane} data-thread={thread}>
      <span className={styles.rail} aria-hidden="true" />
      <p className={styles.head}>
        Thread {thread}
        <span className={styles.seen}>{lastSeenLine(program, thread, witness, snap, done)}</span>
      </p>
      {actions.map((action) => (
        <div
          key={action.id}
          className={styles.block}
          data-action-id={action.id}
          data-kind={action.kind}
          data-current={action.id === currentId}
          data-done={done.has(action.id) && action.id !== currentId}
        >
          <span className={styles.kind}>{action.kind}</span>
          <span className={styles.name}>{targetOf(action)}</span>
          {showValue(action, done, currentId, observed) !== undefined ? (
            <span className={styles.val}>{showValue(action, done, currentId, observed)}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function targetOf(action: Action): string {
  if (action.kind === "read" || action.kind === "write" || action.kind === "cas") return action.target;
  if (action.kind === "lock" || action.kind === "unlock") return action.monitor;
  if (action.kind === "start" || action.kind === "join") return action.child;
  return action.label;
}

function showValue(
  action: Action,
  done: Set<string>,
  currentId: string | undefined,
  observed: Record<string, number>,
): number | undefined {
  if (!(done.has(action.id) || action.id === currentId)) return undefined;
  return observed[action.id];
}
