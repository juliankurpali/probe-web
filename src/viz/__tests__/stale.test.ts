import { describe, expect, it } from "vitest";
import { sceneDef } from "../../content/catalog.ts";
import { buildTrace } from "../../model/trace.ts";
import { witnessFor } from "../../model/witness.ts";
import { staleOnSnapshot } from "../stale.ts";

describe("stale emphasis", () => {
  it("marks a lost-update read that misses the last write", () => {
    const scene = sceneDef("01-lost-update")!;
    const program = scene.programs.broken!;
    const witness = witnessFor(program, "count=1");
    expect(witness).toBeTruthy();
    const trace = buildTrace(program, witness!);
    const hits = trace.snapshots.filter((s) => staleOnSnapshot(program, trace, s).length > 0);
    expect(hits.length).toBeGreaterThan(0);
  });
});
