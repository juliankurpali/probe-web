/**
 * Rule labels for Visualize (Phase 2). Sources checked against Java SE 21 JLS
 * (docs.oracle.com javase specs jls se21 html jls-17.html).
 *
 * The redesign table listed `po` as 17.4.2. In SE 21 that subsection is
 * Actions; program order is 17.4.3. We ship the SE 21 numbers.
 *
 * `volatile-read` in the table was 17.4.7, which in SE 21 is Well-Formed
 * Executions (synchronization-order consistency for volatile reads).
 */

export const JLS_EDITION = "Java SE 21";
/** Path only. No runtime fetch. Java SE 21 JLS chapter 17. */
export const JLS_CHAPTER_URL = "docs.oracle.com/javase/specs/jls/se21/html/jls-17.html";

export type RuleId =
  | "po"
  | "unlock-lock"
  | "volatile"
  | "start"
  | "join"
  | "plain-read"
  | "volatile-read";

export interface Rule {
  id: RuleId;
  label: string;
  source: string;
}

export const RULES: readonly Rule[] = [
  { id: "po", label: "Program order", source: "JLS 17.4.3" },
  { id: "unlock-lock", label: "Unlock then lock", source: "JLS 17.4.4" },
  { id: "volatile", label: "Volatile write then read", source: "JLS 17.4.4" },
  { id: "start", label: "Thread start", source: "JLS 17.4.4" },
  { id: "join", label: "Thread join", source: "JLS 17.4.4" },
  { id: "plain-read", label: "Plain read may see", source: "JLS 17.4.5" },
  {
    id: "volatile-read",
    label: "Volatile read sees last write",
    source: "JLS 17.4.7",
  },
];

export function ruleById(id: RuleId): Rule {
  const found = RULES.find((r) => r.id === id);
  if (!found) throw new Error(`unknown rule ${id}`);
  return found;
}
