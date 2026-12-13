import type { Program } from "../model/types.ts";
import { phraseForAction } from "./phrases.ts";
import styles from "./ThreadLanes.module.css";

export function ThreadLanes({
  program,
  currentId,
  done,
  tab,
}: {
  program: Program;
  currentId: string | undefined;
  done: Set<string>;
  tab: "a" | "b" | "m";
}) {
  const workers = program.threads.filter((t) => t !== "main");
  const a = workers[0] ?? "t1";
  const b = workers[1];
  return (
    <div className={styles.row} data-lanes="true" data-tab={tab}>
      <Lane program={program} thread={a} currentId={currentId} done={done} pane="a" />
      {b ? (
        <Lane program={program} thread={b} currentId={currentId} done={done} pane="b" />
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
  thread,
  currentId,
  done,
  pane,
}: {
  program: Program;
  thread: string;
  currentId: string | undefined;
  done: Set<string>;
  pane: string;
}) {
  const actions = program.actions.filter((a) => a.thread === thread);
  return (
    <div className={styles.lane} data-pane={pane} data-thread={thread}>
      <p>Thread {thread}</p>
      {actions.map((action, i) => (
        <div
          key={action.id}
          className={styles.block}
          data-action-id={action.id}
          data-current={action.id === currentId}
          data-done={done.has(action.id) && action.id !== currentId}
        >
          {phraseForAction(action)}
          {i < actions.length - 1 ? <p className={styles.then}>then</p> : null}
        </div>
      ))}
    </div>
  );
}

