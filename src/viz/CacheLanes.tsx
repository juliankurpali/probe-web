import type { Program, Witness } from "../model/types.ts";
import type { Snapshot } from "../model/trace.ts";
import { isInitWrite } from "../model/types.ts";
import styles from "./CacheLanes.module.css";

export function CacheLanes({
  program,
  witness,
  snap,
  done,
}: {
  program: Program;
  witness: Witness;
  snap: Snapshot | undefined;
  done: Set<string>;
}) {
  const workers = program.threads.filter((t) => t !== "main");
  return (
    <div className={styles.row}>
      {workers.map((thread) => {
        const last = lastRead(program, thread, done);
        const seen = last && snap ? snap.observed[last.id] : undefined;
        const src = last ? witness.rf[last.id] : undefined;
        return (
          <div key={thread} className={styles.lane} data-thread={thread}>
            <p>Last seen on {thread}</p>
            {last && last.kind === "read" && seen !== undefined ? (
              <p>
                {last.target} = {seen}
                {src ? `, from ${isInitWrite(src) ? "init" : src}` : ""}
              </p>
            ) : (
              <p>No read yet.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function lastRead(program: Program, thread: string, done: Set<string>) {
  const reads = program.actions.filter(
    (a) => a.thread === thread && a.kind === "read" && done.has(a.id),
  );
  return reads[reads.length - 1];
}
