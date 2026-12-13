import { describe, expect, it } from "vitest";
import { sceneDef } from "../../content/catalog.ts";
import { producesTarget, runChecker } from "../check.ts";

const scene1 = sceneDef("01-lost-update")!;
const scene2 = sceneDef("02-visibility")!;

describe("apply checker", () => {
  it("fails the broken lost-update counter", () => {
    const r = runChecker(scene1, { field: "plain", synchronized: false });
    expect(r.kind).toBe("failed");
    if (r.kind === "failed") expect(r.counterexample).toBe("count=1");
  });

  it("fails volatile on lost-update", () => {
    const r = runChecker(scene1, { field: "volatile", synchronized: false });
    expect(r.kind).toBe("failed");
  });

  it("passes AtomicInteger", () => {
    const r = runChecker(scene1, { field: "atomic", synchronized: false });
    expect(r.kind).toBe("passed");
    if (r.kind === "passed") expect(r.fixId).toBe("atomic");
  });

  it("passes synchronized and flags over-lock with atomic", () => {
    const ok = runChecker(scene1, { field: "plain", synchronized: true });
    expect(ok.kind).toBe("passed");
    const over = runChecker(scene1, { field: "atomic", synchronized: true });
    expect(over.kind).toBe("passed-overlocked");
  });

  it("accepts volatile on the flag scene", () => {
    const r = runChecker(scene2, { field: "volatile", synchronized: false });
    expect(r.kind).toBe("passed");
  });

  it("break-it finds count=1 after dropping atomic", () => {
    expect(producesTarget(scene1, { field: "plain", synchronized: false }, "count=1")).toBe(true);
    expect(producesTarget(scene1, { field: "atomic", synchronized: false }, "count=1")).toBe(false);
    expect(producesTarget(scene2, { field: "plain", synchronized: false }, "r1=1,r2=0")).toBe(true);
    expect(producesTarget(scene2, { field: "volatile", synchronized: false }, "r1=1,r2=0")).toBe(
      false,
    );
  });
});
