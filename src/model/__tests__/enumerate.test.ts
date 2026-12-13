import { describe, expect, it } from "vitest";
import { enumerateOutcomes, MAX_CANDIDATES, outcomeList } from "../enumerate.ts";
import { lostUpdate, singleThread, twoThreadsNoShare } from "./programs.ts";

describe("enumerate", () => {
  it("a program with a single thread returns exactly one outcome", () => {
    const result = enumerateOutcomes(singleThread());
    expect(outcomeList(result)).toEqual(["x=1"]);
  });

  it("a two-thread program with no shared state returns exactly one outcome", () => {
    const result = enumerateOutcomes(twoThreadsNoShare());
    expect(outcomeList(result)).toEqual(["r1=1,r2=1"]);
  });

  it("throws when the candidate limit is exceeded", () => {
    expect(() => enumerateOutcomes(lostUpdate(), { maxCandidates: 1 })).toThrow(
      /candidate limit exceeded/,
    );
  });

  it("uses 50000 as the default candidate cap", () => {
    expect(MAX_CANDIDATES).toBe(50_000);
  });

  it("enumerates scene 1 (lost update) in under 100ms", () => {
    const p = lostUpdate();
    const t0 = performance.now();
    const result = enumerateOutcomes(p);
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(100);
    expect(result.candidates).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(result.outcomes.size).toBeGreaterThan(0);
  });
});
