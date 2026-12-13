import { describe, expect, it } from "vitest";
import { applyImportedProgress, mergeProgress, parseImportedProgress } from "../exportImport.ts";
import { defaultProgress } from "../schema.ts";

describe("progress export and import", () => {
  it("round-trips a stored document", () => {
    const original = defaultProgress();
    original.scenes["01-lost-update"] = {
      ...original.scenes["01-lost-update"]!,
      applyPassed: true,
      beats: {
        understand: "done",
        visualize: "seen",
        experiment: null,
        apply: "done",
        verify: null,
      },
    };
    const text = JSON.stringify(original);
    const parsed = parseImportedProgress(text);
    expect(parsed?.scenes["01-lost-update"]?.applyPassed).toBe(true);
    const merged = mergeProgress(defaultProgress(), parsed!);
    expect(merged.scenes["01-lost-update"]?.beats.understand).toBe("done");
  });

  it("rejects invalid JSON", () => {
    expect(parseImportedProgress("{nope")).toBeNull();
    expect(applyImportedProgress(defaultProgress(), "[]")).toBeNull();
  });
});
