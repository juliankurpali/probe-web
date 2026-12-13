import { buildProgram } from "../../model/dsl.ts";
import type { Program } from "../../model/types.ts";

function joinRead(id: string, title: string, readBeforeJoin: boolean): Program {
  return buildProgram({ id, title, init: { value: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.write("value", 42, "plain");
    });
    if (readBeforeJoin) {
      m.read("value", "r1", "plain");
      m.join("t1");
    } else {
      m.join("t1");
      m.read("value", "r1", "plain");
    }
    m.print("r1", "r1");
  });
}

export const joinReadPrograms: Record<string, Program> = {
  broken: joinRead("s9-broken", "read before join", true),
  fixed: joinRead("s9-fixed", "join before read", false),
};