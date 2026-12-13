import { describe, expect, it } from "vitest";
import { enumerateOutcomes } from "../enumerate.ts";
import { buildTrace } from "../trace.ts";
import { isInitWrite } from "../types.ts";
import { lostUpdate } from "./programs.ts";

describe("trace snapshots", () => {
  it("each read's displayed value equals the rf write's value", () => {
    const p = lostUpdate();
    const result = enumerateOutcomes(p);
    const witness = [...result.outcomes.values()][0];
    expect(witness).toBeDefined();
    if (!witness) return;
    const trace = buildTrace(p, witness);
    const last = trace.snapshots[trace.snapshots.length - 1];
    expect(last).toBeDefined();
    for (const action of p.actions) {
      if (action.kind !== "read") continue;
      const writeId = witness.rf[action.id];
      expect(writeId).toBeDefined();
      if (!writeId) continue;
      const fromWrite = isInitWrite(writeId)
        ? witness.values[writeId]
        : witness.values[writeId];
      expect(last?.observed[action.id] ?? witness.values[action.id]).toBe(fromWrite);
      expect(witness.values[action.id]).toBe(fromWrite);
    }
  });

  it("lane status matches the step", () => {
    const p = lostUpdate();
    const result = enumerateOutcomes(p);
    const witness = [...result.outcomes.values()][0];
    if (!witness) throw new Error("missing witness");
    const trace = buildTrace(p, witness);
    expect(trace.snapshots[0]?.lanes.main).toBe("idle");
    const last = trace.snapshots[trace.snapshots.length - 1];
    expect(last?.lanes.main).toBe("done");
    const byId = new Map(p.actions.map((a) => [a.id, a]));
    for (const snap of trace.snapshots) {
      if (snap.step === 0) continue;
      const current = trace.order[snap.step - 1];
      if (!current) continue;
      const thread = byId.get(current)?.thread;
      if (!thread) continue;
      const status = snap.lanes[thread];
      expect(status === "running" || status === "done").toBe(true);
    }
  });
});
