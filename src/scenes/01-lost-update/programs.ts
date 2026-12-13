import { buildProgram } from "../../model/dsl.ts";
import type { Access, Program } from "../../model/types.ts";

function counter(
  id: string,
  title: string,
  mode: "plain" | "volatile" | "sync" | "atomic",
  threads: number,
): Program {
  const access: Access = mode === "volatile" ? "volatile" : "plain";
  return buildProgram({ id, title, init: { count: 0 } }, (m) => {
    for (let i = 1; i <= threads; i++) {
      const name = `t${i}`;
      m.spawn(name, (t) => {
        if (mode === "atomic") t.fetchAdd("count", 1, `n${i}`);
        else if (mode === "sync") t.sync("m", () => t.inc("count", access));
        else t.inc("count", access);
      });
    }
    for (let i = 1; i <= threads; i++) m.join(`t${i}`);
    m.read("count", "count");
    m.print("count", "count");
  });
}

export const lostUpdatePrograms: Record<string, Program> = {
  broken: counter("s1-broken", "plain count++", "plain", 2),
  volatile: counter("s1-vol", "volatile count++", "volatile", 2),
  synced: counter("s1-sync", "synchronized count++", "sync", 2),
  atomic: counter("s1-atomic", "AtomicInteger", "atomic", 2),
  three: counter("s1-three", "three plain count++", "plain", 3),
};
