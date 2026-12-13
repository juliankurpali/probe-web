import { describe, expect, it } from "vitest";
import { buildHappensBefore, hb, transitiveClosure } from "../happensBefore.ts";
import { enumerateOutcomes } from "../enumerate.ts";
import { threadStart } from "./programs.ts";

describe("happens-before", () => {
  it("closes program-order edges transitively", () => {
    const rel = transitiveClosure(
      ["a", "b", "c"],
      [
        { from: "a", to: "b", rule: "po" },
        { from: "b", to: "c", rule: "po" },
      ],
    );
    expect(rel.hasCycle).toBe(false);
    expect(hb("a", "c", rel)).toBe(true);
    expect(hb("c", "a", rel)).toBe(false);
  });

  it("detects cycles", () => {
    const rel = transitiveClosure(
      ["a", "b"],
      [
        { from: "a", to: "b", rule: "po" },
        { from: "b", to: "a", rule: "volatile" },
      ],
    );
    expect(rel.hasCycle).toBe(true);
  });

  it("thread start makes the parent's write happen-before the child's read (JLS 17.4.4)", () => {
    const p = threadStart();
    const result = enumerateOutcomes(p);
    const witness = result.outcomes.get("r1=5");
    expect(witness).toBeDefined();
    if (!witness) return;
    const rel = buildHappensBefore(p, witness.syncOrder);
    const write = p.actions.find((a) => a.kind === "write");
    const read = p.actions.find((a) => a.kind === "read");
    expect(write && read && hb(write.id, read.id, rel)).toBe(true);
  });
});
