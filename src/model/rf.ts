import { hb, type HappensBefore } from "./happensBefore.ts";
import type { Action, CasAction, Outcome, Program, WriteAction } from "./types.ts";
import { initWriteId } from "./types.ts";

export type CasState = { rf: Record<string, string>; values: Record<string, number> };

export function resolveCas(program: Program, syncOrder: string[]): CasState {
  const ids = new Map(program.actions.map((a) => [a.id, a]));
  const last = new Map<string, { id: string; value: number }>();
  for (const [v, n] of Object.entries(program.init)) {
    last.set(v, { id: initWriteId(v), value: n });
  }
  const rf: Record<string, string> = {};
  const values: Record<string, number> = {};
  for (const id of syncOrder) {
    const action = ids.get(id);
    if (!action) continue;
    if (action.kind === "write" && action.access === "volatile" && typeof action.value === "number") {
      last.set(action.target, { id: action.id, value: action.value });
      values[action.id] = action.value;
      continue;
    }
    if (action.kind !== "cas") continue;
    const seen = last.get(action.target) ?? { id: initWriteId(action.target), value: 0 };
    rf[action.id] = seen.id;
    applyCas(action, seen, last, values);
  }
  return { rf, values };
}

function applyCas(
  action: CasAction,
  seen: { id: string; value: number },
  last: Map<string, { id: string; value: number }>,
  values: Record<string, number>,
): void {
  if (action.variant === "fetchAdd") {
    const next = seen.value + action.delta;
    values[action.id] = next;
    last.set(action.target, { id: action.id, value: next });
    return;
  }
  const ok = seen.value === action.expected;
  values[action.id] = ok ? 1 : 0;
  if (ok) last.set(action.target, { id: action.id, value: action.update });
}

export function candidateWrites(
  program: Program,
  read: Extract<Action, { kind: "read" }>,
  rel: HappensBefore,
  syncOrder: string[],
  casRf: CasState,
): string[] {
  if (read.access === "volatile") {
    return [lastVolatileWrite(program, read, syncOrder, casRf)];
  }
  const writes = writesTo(program, read.target, casRf);
  return writes.filter((w) => allowedPlain(w, read.id, writes, rel));
}

function lastVolatileWrite(
  program: Program,
  read: Extract<Action, { kind: "read" }>,
  syncOrder: string[],
  casRf: CasState,
): string {
  const ids = new Map(program.actions.map((a) => [a.id, a]));
  let last = initWriteId(read.target);
  for (const id of syncOrder) {
    if (id === read.id) break;
    const action = ids.get(id);
    if (!action) continue;
    if (action.kind === "write" && action.access === "volatile" && action.target === read.target) {
      last = action.id;
    }
    if (action.kind === "cas" && action.target === read.target) {
      const wrote = action.variant === "fetchAdd" || casRf.values[action.id] === 1;
      if (wrote) last = action.id;
    }
  }
  return last;
}

function writesTo(program: Program, target: string, casRf: CasState): string[] {
  const out = [initWriteId(target)];
  for (const action of program.actions) {
    if (action.kind === "write" && action.target === target) out.push(action.id);
    if (action.kind === "cas" && action.target === target) {
      const wrote = action.variant === "fetchAdd" || casRf.values[action.id] === 1;
      if (wrote) out.push(action.id);
    }
  }
  return out;
}

function allowedPlain(
  writeId: string,
  readId: string,
  writes: string[],
  rel: HappensBefore,
): boolean {
  if (writeId === readId) return false;
  if (hb(readId, writeId, rel)) return false;
  for (const other of writes) {
    if (other === writeId) continue;
    if (hbWrite(writeId, other, rel) && hbWrite(other, readId, rel)) return false;
  }
  return true;
}

function hbWrite(from: string, to: string, rel: HappensBefore): boolean {
  if (from.startsWith("init:")) return true;
  if (to.startsWith("init:")) return false;
  return hb(from, to, rel);
}

export function* product(
  choices: { read: Extract<Action, { kind: "read" }>; options: string[] }[],
): Generator<Record<string, string>> {
  function* rec(i: number, acc: Record<string, string>): Generator<Record<string, string>> {
    const ch = choices[i];
    if (!ch) {
      yield { ...acc };
      return;
    }
    for (const w of ch.options) {
      acc[ch.read.id] = w;
      yield* rec(i + 1, acc);
    }
  }
  yield* rec(0, {});
}

export function computeValues(
  program: Program,
  rf: Record<string, string>,
  casValues: Record<string, number>,
): Record<string, number> | undefined {
  const values: Record<string, number> = { ...casValues };
  for (const [k, v] of Object.entries(program.init)) values[initWriteId(k)] = v;
  const defs = registerDefs(program);
  const nodes = program.actions.map((a) => a.id);
  const deps = new Map<string, string[]>(nodes.map((id) => [id, []]));
  addPoDeps(program, deps);
  for (const [readId, writeId] of Object.entries(rf)) {
    if (!writeId.startsWith("init:")) deps.get(readId)?.push(writeId);
  }
  addOperandDeps(program, defs, deps);
  const order = topo(nodes, deps);
  if (!order) return undefined;
  const ids = new Map(program.actions.map((a) => [a.id, a]));
  for (const id of order) {
    const action = ids.get(id);
    if (!action || action.kind === "cas") continue;
    const v = evalAction(action, values, rf, defs);
    if (v === undefined) return undefined;
    values[id] = v;
  }
  for (const action of program.actions) {
    if (action.kind === "read") values[action.into] = values[action.id] ?? 0;
    if (action.kind === "cas") values[action.into] = values[action.id] ?? 0;
  }
  return values;
}

function registerDefs(program: Program): Map<string, string> {
  const defs = new Map<string, string>();
  for (const action of program.actions) {
    if (action.kind === "read" || action.kind === "cas") defs.set(action.into, action.id);
  }
  return defs;
}

function addPoDeps(program: Program, deps: Map<string, string[]>): void {
  for (const thread of program.threads) {
    const list = program.actions.filter((a) => a.thread === thread);
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const cur = list[i];
      if (prev && cur) deps.get(cur.id)?.push(prev.id);
    }
  }
}

function addOperandDeps(
  program: Program,
  defs: Map<string, string>,
  deps: Map<string, string[]>,
): void {
  for (const action of program.actions) {
    if (action.kind !== "write" || typeof action.value === "number") continue;
    const src = defs.get(action.value.reg);
    if (src) deps.get(action.id)?.push(src);
  }
}

function topo(nodes: string[], deps: Map<string, string[]>): string[] | undefined {
  const indeg = new Map<string, number>(nodes.map((n) => [n, 0]));
  const fwd = new Map<string, string[]>(nodes.map((n) => [n, []]));
  for (const [n, ds] of deps) {
    for (const d of ds) {
      if (!indeg.has(d)) continue;
      fwd.get(d)?.push(n);
      indeg.set(n, (indeg.get(n) ?? 0) + 1);
    }
  }
  const q = nodes.filter((n) => (indeg.get(n) ?? 0) === 0);
  const out: string[] = [];
  while (q.length) {
    const n = q.pop();
    if (n === undefined) break;
    out.push(n);
    for (const m of fwd.get(n) ?? []) {
      const next = (indeg.get(m) ?? 0) - 1;
      indeg.set(m, next);
      if (next === 0) q.push(m);
    }
  }
  return out.length === nodes.length ? out : undefined;
}

function evalAction(
  action: Action,
  values: Record<string, number>,
  rf: Record<string, string>,
  defs: Map<string, string>,
): number | undefined {
  switch (action.kind) {
    case "read": {
      const w = rf[action.id];
      if (w === undefined) return undefined;
      return values[w];
    }
    case "write":
      return evalOperand(action, values, defs);
    case "print": {
      const src = defs.get(action.reg);
      if (!src) return values[action.reg];
      return values[src];
    }
    default:
      return 0;
  }
}

function evalOperand(
  action: WriteAction,
  values: Record<string, number>,
  defs: Map<string, string>,
): number | undefined {
  if (typeof action.value === "number") return action.value;
  const src = defs.get(action.value.reg);
  const base = src !== undefined ? values[src] : values[action.value.reg];
  if (base === undefined) return undefined;
  return base + (action.value.add ?? 0);
}

export function printedOutcome(program: Program, values: Record<string, number>): Outcome {
  const parts = program.actions
    .filter((a): a is Extract<Action, { kind: "print" }> => a.kind === "print")
    .map((a) => `${a.label}=${values[a.id] ?? values[a.reg] ?? 0}`);
  return parts.join(",");
}
