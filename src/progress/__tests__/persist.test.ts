import { describe, expect, it } from "vitest";
import { applyImportedProgress, mergeProgress, parseImportedProgress } from "../exportImport.ts";
import { defaultProgress, migrateProgress } from "../schema.ts";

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

  it("migrates a v1 document and keeps applyPassed", () => {
    const v1 = {
      schema: 1 as const,
      updatedAt: "2026-01-01T00:00:00.000Z",
      scenes: defaultProgress().scenes,
      settings: { motion: "system" as const, theme: "light" as const },
    };
    v1.scenes["01-lost-update"] = {
      ...v1.scenes["01-lost-update"]!,
      applyPassed: true,
    };
    const migrated = migrateProgress(v1);
    expect(migrated?.schema).toBe(2);
    expect(migrated?.intros).toEqual({});
    expect(migrated?.scenes["01-lost-update"]?.applyPassed).toBe(true);
  });

  it("rejects invalid JSON", () => {
    expect(parseImportedProgress("{nope")).toBeNull();
    expect(applyImportedProgress(defaultProgress(), "[]")).toBeNull();
  });
});
