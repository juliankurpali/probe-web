import type { Program, Witness } from "../model/types.ts";
import type { Snapshot } from "../model/trace.ts";
import { isInitWrite } from "../model/types.ts";

export function lastSeenLine(
  program: Program,
  thread: string,
  witness: Witness,
  snap: Snapshot | undefined,
  done: Set<string>,
): string {
  const reads = program.actions.filter(
    (a) => a.thread === thread && a.kind === "read" && done.has(a.id),
  );
  const last = reads[reads.length - 1];
  if (!last || last.kind !== "read" || !snap) return "No read yet.";
  const seen = snap.observed[last.id];
  if (seen === undefined) return "No read yet.";
  const src = witness.rf[last.id];
  const from = src ? (isInitWrite(src) ? "init" : src) : undefined;
  return from ? `${last.target} = ${seen}, from ${from}` : `${last.target} = ${seen}`;
}
