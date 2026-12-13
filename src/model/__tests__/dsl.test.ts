import { describe, expect, it } from "vitest";
import { buildProgram } from "../dsl.ts";

describe("dsl expansion", () => {
  it("inc expands to a plain read then a write of reg+1 with stable ids", () => {
    const p = buildProgram({ id: "inc", title: "inc", init: { count: 0 } }, (m) => {
      m.inc("count");
    });
    expect(p.actions.map((a) => a.kind)).toEqual(["read", "write"]);
    const read = p.actions[0];
    const write = p.actions[1];
    expect(read?.id).toBe("main.0");
    expect(write?.id).toBe("main.1");
    if (read?.kind !== "read" || write?.kind !== "write") throw new Error("kinds");
    expect(read.access).toBe("plain");
    expect(read.target).toBe("count");
    expect(write.access).toBe("plain");
    expect(write.value).toEqual({ reg: read.into, add: 1 });
  });

  it("publish and publishVolatile expand to writes", () => {
    const p = buildProgram({ id: "pub", title: "pub", init: { x: 0, y: 0 } }, (m) => {
      m.publish("x", 1);
      m.publishVolatile("y", 1);
    });
    expect(p.actions[0]).toMatchObject({ kind: "write", access: "plain", target: "x", value: 1 });
    expect(p.actions[1]).toMatchObject({
      kind: "write",
      access: "volatile",
      target: "y",
      value: 1,
    });
  });

  it("sync wraps the body in lock and unlock", () => {
    const p = buildProgram({ id: "sync", title: "sync", init: { x: 0 } }, (m) => {
      m.sync("m", () => m.write("x", 1));
    });
    expect(p.actions.map((a) => a.kind)).toEqual(["lock", "write", "unlock"]);
    expect(p.actions[0]).toMatchObject({ kind: "lock", monitor: "m", id: "main.0" });
    expect(p.actions[2]).toMatchObject({ kind: "unlock", monitor: "m", id: "main.2" });
  });

  it("spawn emits start then child-thread actions", () => {
    const p = buildProgram({ id: "sp", title: "sp", init: {} }, (m) => {
      m.spawn("w", (t) => t.publish("x", 1));
      m.join("w");
    });
    expect(p.threads).toEqual(["main", "w"]);
    expect(p.actions[0]).toMatchObject({ kind: "start", child: "w", thread: "main", id: "main.0" });
    expect(p.actions[1]).toMatchObject({ kind: "write", thread: "w", id: "w.0" });
    expect(p.actions[2]).toMatchObject({ kind: "join", child: "w", id: "main.1" });
  });
});
