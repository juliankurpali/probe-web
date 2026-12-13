import type { Action } from "../model/types.ts";

export function phraseForAction(action: Action, observed: Record<string, number> = {}): string {
  const seen = observed[action.id];
  switch (action.kind) {
    case "read":
      return seen === undefined
        ? `${action.thread} reads ${action.target}`
        : `${action.thread} reads ${action.target} as ${seen}`;
    case "write":
      return `${action.thread} writes ${action.target}`;
    case "cas":
      return `${action.thread} updates ${action.target} atomically`;
    case "print":
      return `${action.thread} prints ${action.label}`;
    case "lock":
      return `${action.thread} takes the lock ${action.monitor}`;
    case "unlock":
      return `${action.thread} releases the lock ${action.monitor}`;
    case "start":
      return `${action.thread} starts ${action.child}`;
    case "join":
      return `${action.thread} joins ${action.child}`;
  }
}

export function stalePhrase(target: string): string {
  return `stale read of ${target}`;
}
