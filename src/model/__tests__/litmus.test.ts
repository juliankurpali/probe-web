import { describe, expect, it } from "vitest";
import { enumerateOutcomes, outcomeList } from "../enumerate.ts";
import type { Outcome, Program } from "../types.ts";
import {
  atomicCounter,
  casRetry,
  dcl,
  loadBuffering,
  lostUpdate,
  messagePassing,
  monitorHandoff,
  monotonicFlag,
  storeBuffering,
  threadJoin,
  threadStart,
} from "./programs.ts";

function assertLitmus(
  program: Program,
  expected: { mustContain: Outcome[]; mustExclude: Outcome[] },
): ReturnType<typeof enumerateOutcomes> {
  const result = enumerateOutcomes(program);
  const set = new Set(outcomeList(result));
  for (const o of expected.mustContain) {
    expect(set.has(o), `mustContain missing ${o}; got ${[...set].join(" | ")}`).toBe(true);
  }
  for (const o of expected.mustExclude) {
    expect(set.has(o), `mustExclude present ${o}; got ${[...set].join(" | ")}`).toBe(false);
  }
  return result;
}

describe("litmus L1–L14", () => {
  it("L1 lost update (plain) JLS 17.4.5: mustContain count=1 and count=2", () => {
    assertLitmus(lostUpdate(), {
      mustContain: ["count=1", "count=2"],
      mustExclude: ["count=0", "count=3"],
    });
  });

  it("L2 store buffering plain JLS 17.4.5: mustContain r1=0,r2=0", () => {
    assertLitmus(storeBuffering("plain"), {
      mustContain: ["r1=0,r2=0"],
      mustExclude: [],
    });
  });

  it("L3 store buffering volatile JLS 17.4.4 / 17.4.7: mustExclude r1=0,r2=0", () => {
    assertLitmus(storeBuffering("volatile"), {
      mustContain: ["r1=1,r2=1"],
      mustExclude: ["r1=0,r2=0"],
    });
  });

  it("L4 message passing plain JLS 17.4.5: mustContain r1=1,r2=0", () => {
    assertLitmus(messagePassing("plain"), {
      mustContain: ["r1=1,r2=0"],
      mustExclude: [],
    });
  });

  it("L5 message passing volatile flag JLS 17.4.4: mustExclude r1=1,r2=0", () => {
    assertLitmus(messagePassing("volatile"), {
      mustContain: ["r1=1,r2=42"],
      mustExclude: ["r1=1,r2=0"],
    });
  });

  it("L6 monitor handoff JLS 17.4.4: r1=0 only when t2 locks first", () => {
    const p = monitorHandoff();
    const result = assertLitmus(p, {
      mustContain: ["r1=0", "r1=1"],
      mustExclude: [],
    });
    const stale = result.outcomes.get("r1=0");
    const fresh = result.outcomes.get("r1=1");
    expect(stale).toBeDefined();
    expect(fresh).toBeDefined();
    const t1Lock = p.actions.find((a) => a.kind === "lock" && a.thread === "t1")?.id;
    const t2Lock = p.actions.find((a) => a.kind === "lock" && a.thread === "t2")?.id;
    expect(t1Lock && t2Lock).toBeTruthy();
    if (!stale || !fresh || !t1Lock || !t2Lock) return;
    expect(stale.syncOrder.indexOf(t2Lock)).toBeLessThan(stale.syncOrder.indexOf(t1Lock));
    expect(fresh.syncOrder.indexOf(t1Lock)).toBeLessThan(fresh.syncOrder.indexOf(t2Lock));
  });

  it("L7 thread start JLS 17.4.4: mustExclude r1=0", () => {
    assertLitmus(threadStart(), {
      mustContain: ["r1=5"],
      mustExclude: ["r1=0"],
    });
  });

  it("L8 thread join JLS 17.4.4: mustExclude r1=0", () => {
    assertLitmus(threadJoin(), {
      mustContain: ["r1=7"],
      mustExclude: ["r1=0"],
    });
  });

  it("L9 DCL without volatile JLS 17.4.5: publication with r2=0 is allowed", () => {
    assertLitmus(dcl("plain"), {
      mustContain: ["r1=1,r2=0"],
      mustExclude: [],
    });
  });

  it("L10 DCL with volatile ref JLS 17.4.4: mustExclude publication with r2=0", () => {
    assertLitmus(dcl("volatile"), {
      mustContain: ["r1=1,r2=42"],
      mustExclude: ["r1=1,r2=0"],
    });
  });

  it("L11 load buffering with dependency (OOTA exclusion) JLS 17.4.8", () => {
    assertLitmus(loadBuffering(), {
      mustContain: ["r1=0,r2=0"],
      mustExclude: ["r1=1,r2=1"],
    });
  });

  it("L12 volatile monotonic visibility JLS 17.4.7: mustExclude r1=1,r2=0", () => {
    assertLitmus(monotonicFlag(), {
      mustContain: ["r1=0,r2=0", "r1=0,r2=1", "r1=1,r2=1"],
      mustExclude: ["r1=1,r2=0"],
    });
  });

  it("L13 AtomicInteger incrementAndGet: only count=2", () => {
    assertLitmus(atomicCounter(), {
      mustContain: ["count=2"],
      mustExclude: ["count=0", "count=1"],
    });
    const result = enumerateOutcomes(atomicCounter());
    expect(outcomeList(result)).toEqual(["count=2"]);
  });

  it("L14 CAS retry: exactly one thread wins in every outcome", () => {
    const result = assertLitmus(casRetry(), {
      mustContain: ["t1=1,t2=0", "t1=0,t2=1"],
      mustExclude: ["t1=1,t2=1", "t1=0,t2=0"],
    });
    for (const outcome of result.outcomes.keys()) {
      const m = /^t1=(\d),t2=(\d)$/.exec(outcome);
      expect(m, outcome).toBeTruthy();
      expect(Number(m?.[1]) + Number(m?.[2])).toBe(1);
    }
  });
});
