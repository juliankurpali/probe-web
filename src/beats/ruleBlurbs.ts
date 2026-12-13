import type { RuleId } from "../model/rules.ts";

/** Plain-language labels for the visualize page. Does not replace JLS citations. */
export const RULE_BLURBS: Record<RuleId, string> = {
  po: "Keep actions in program order inside one thread.",
  "unlock-lock": "An unlock on a monitor happens-before a later lock of the same monitor.",
  volatile: "A volatile write happens-before a later volatile read of that field.",
  start: "A thread start happens-before the first action of the started thread.",
  join: "All actions of a thread happen-before a successful join on that thread.",
  "plain-read": "A plain read may see any value the model already allows for that field.",
  "volatile-read": "A volatile read sees the last volatile write in synchronization order.",
};