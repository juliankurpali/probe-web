import { buildProgram } from "../../model/dsl.ts";
import type { Access, Program } from "../../model/types.ts";

function flagProgram(id: string, title: string, access: Access, locked: boolean): Program {
  return buildProgram({ id, title, init: { flag: 0 } }, (m) => {
    m.spawn("w", (t) => {
      const body = () => {
        t.read("flag", "r1", access);
        t.read("flag", "r2", access);
      };
      if (locked) t.sync("m", body);
      else body();
      t.print("r1", "r1");
      t.print("r2", "r2");
    });
    if (locked) m.sync("m", () => m.write("flag", 1, access));
    else m.write("flag", 1, access);
    m.join("w");
  });
}

export const visibilityPrograms: Record<string, Program> = {
  broken: flagProgram("s2-broken", "plain flag", "plain", false),
  volatile: flagProgram("s2-vol", "volatile flag", "volatile", false),
  synced: flagProgram("s2-sync", "synchronized flag", "plain", true),
};
