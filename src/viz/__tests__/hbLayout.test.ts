import { describe, expect, it } from "vitest";
import { lostUpdatePrograms } from "../../scenes/01-lost-update/programs.ts";
import { buildHappensBefore } from "../../model/happensBefore.ts";
import { anyWitness } from "../../model/witness.ts";
import { drawableEdges, hbPoints } from "../hbLayout.ts";

describe("hbLayout", () => {
  it("places worker actions and keeps program-order edges drawable", () => {
    const program = lostUpdatePrograms.broken;
    expect(program).toBeDefined();
    if (!program) return;
    const witness = anyWitness(program);
    expect(witness).toBeDefined();
    const points = hbPoints(program);
    const rel = buildHappensBefore(program, witness!.syncOrder);
    const po = drawableEdges(rel.edges, true, points);
    expect(po.some((e) => e.rule === "po")).toBe(true);
    const withoutPo = drawableEdges(rel.edges, false, points);
    expect(withoutPo.every((e) => e.rule !== "po")).toBe(true);
  });
});
