import { describe, expect, it } from "vitest";
import { enumerateOutcomes, outcomeList } from "../../../model/enumerate.ts";
import { visibilityMeta } from "../scene.ts";
import { visibilityPrograms } from "../programs.ts";

describe("scene 2 failOutcome", () => {
  it("is produced by the broken program", () => {
    const broken = visibilityPrograms[visibilityMeta.brokenProgram];
    expect(broken).toBeDefined();
    const got = outcomeList(enumerateOutcomes(broken!));
    expect(visibilityMeta.failOutcome).toBe("r1=1,r2=0");
    expect(got).toContain("r1=1,r2=0");
  });
});
