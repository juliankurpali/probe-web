/**
 * Teaching subset of the JLS SE 21 memory model (chapter 17.4).
 *
 * `cas` extends section 7.2. AtomicInteger CAS / fetch-and-add is one
 * synchronization action (a volatile read, and a volatile write on success).
 */

export type Access = "plain" | "volatile";

export type Operand = number | { readonly reg: string; readonly add?: number };

export type ReadAction = {
  kind: "read";
  id: string;
  thread: string;
  target: string;
  access: Access;
  into: string;
};

export type WriteAction = {
  kind: "write";
  id: string;
  thread: string;
  target: string;
  access: Access;
  value: Operand;
};

export type LockAction = {
  kind: "lock";
  id: string;
  thread: string;
  monitor: string;
};

export type UnlockAction = {
  kind: "unlock";
  id: string;
  thread: string;
  monitor: string;
};

export type StartAction = {
  kind: "start";
  id: string;
  thread: string;
  child: string;
};

export type JoinAction = {
  kind: "join";
  id: string;
  thread: string;
  child: string;
};

export type PrintAction = {
  kind: "print";
  id: string;
  thread: string;
  label: string;
  reg: string;
};

export type CasCompareAndSet = {
  kind: "cas";
  variant: "compareAndSet";
  id: string;
  thread: string;
  target: string;
  expected: number;
  update: number;
  into: string;
};

export type CasFetchAdd = {
  kind: "cas";
  variant: "fetchAdd";
  id: string;
  thread: string;
  target: string;
  delta: number;
  into: string;
};

export type CasAction = CasCompareAndSet | CasFetchAdd;

export type Action =
  | ReadAction
  | WriteAction
  | LockAction
  | UnlockAction
  | StartAction
  | JoinAction
  | PrintAction
  | CasAction;

export interface Program {
  id: string;
  title: string;
  init: Record<string, number>;
  threads: string[];
  actions: Action[];
}

/** Canonical printed values, e.g. "r1=1,r2=0". */
export type Outcome = string;

export interface Witness {
  outcome: Outcome;
  /** Read or observing cas id -> write id (or initWriteId). */
  rf: Record<string, string>;
  syncOrder: string[];
  values: Record<string, number>;
}

export interface EnumerationResult {
  outcomes: Map<Outcome, Witness>;
  candidates: number;
}

export const INIT_PREFIX = "init:";

export function initWriteId(target: string): string {
  return `${INIT_PREFIX}${target}`;
}

export function isInitWrite(id: string): boolean {
  return id.startsWith(INIT_PREFIX);
}

export function isSync(action: Action): boolean {
  switch (action.kind) {
    case "lock":
    case "unlock":
    case "start":
    case "join":
    case "cas":
      return true;
    case "read":
    case "write":
      return action.access === "volatile";
    case "print":
      return false;
  }
}

export function isCountedAction(action: Action): boolean {
  return action.kind !== "start" && action.kind !== "join" && action.kind !== "print";
}

export function isWriteLike(action: Action): boolean {
  return action.kind === "write" || action.kind === "cas";
}
