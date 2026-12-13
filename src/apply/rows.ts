import type { Action, Program } from "../model/types.ts";
import type { ApplyEdits } from "./check.ts";

export type RowEdit = {
  id: string;
  access: "plain" | "volatile";
  synchronized: boolean;
  atomic: boolean;
};

export function initialRows(program: Program): RowEdit[] {
  return program.actions.map((action) => ({
    id: action.id,
    access: accessOf(action),
    synchronized: action.kind === "lock" || action.kind === "unlock",
    atomic: action.kind === "cas",
  }));
}

export function fieldTarget(action: Action): string | undefined {
  if (action.kind === "read" || action.kind === "write" || action.kind === "cas") {
    return action.target;
  }
  return undefined;
}

export function patchRows(
  rows: RowEdit[],
  program: Program,
  id: string,
  patch: Partial<Pick<RowEdit, "access" | "synchronized" | "atomic">>,
): RowEdit[] {
  const action = program.actions.find((a) => a.id === id);
  const target = action ? fieldTarget(action) : undefined;
  return rows.map((row) => {
    const other = program.actions.find((a) => a.id === row.id);
    const sameField = Boolean(target && other && fieldTarget(other) === target);
    if (row.id !== id && !sameField) return row;
    const next = { ...row, ...patch };
    if (patch.atomic) {
      next.atomic = true;
      next.access = "plain";
    }
    if (patch.atomic === false) next.atomic = false;
    if (patch.access === "volatile") next.atomic = false;
    return next;
  });
}

export function editsFromRows(rows: RowEdit[], program: Program, allowed: Set<string>): ApplyEdits {
  const fieldIds = new Set(
    program.actions.filter((a) => fieldTarget(a)).map((a) => a.id),
  );
  const fieldRows = rows.filter((r) => fieldIds.has(r.id));
  const synchronized =
    allowed.has("synchronized") && fieldRows.length > 0 && fieldRows.every((r) => r.synchronized);
  if (allowed.has("atomic") && fieldRows.some((r) => r.atomic)) {
    return { field: "atomic", synchronized };
  }
  if (
    allowed.has("volatile") &&
    fieldRows.length > 0 &&
    fieldRows.every((r) => r.access === "volatile")
  ) {
    return { field: "volatile", synchronized };
  }
  return { field: "plain", synchronized };
}

function accessOf(action: Action): "plain" | "volatile" {
  if (action.kind === "read" || action.kind === "write") return action.access;
  return "plain";
}
