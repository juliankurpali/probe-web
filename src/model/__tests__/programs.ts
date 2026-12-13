import { buildProgram } from "../dsl.ts";
import type { Program } from "../types.ts";

export function lostUpdate(): Program {
  return buildProgram({ id: "l1", title: "lost update", init: { count: 0 } }, (m) => {
    m.spawn("t1", (t) => t.inc("count"));
    m.spawn("t2", (t) => t.inc("count"));
    m.join("t1");
    m.join("t2");
    m.read("count", "count");
    m.print("count", "count");
  });
}

export function storeBuffering(access: "plain" | "volatile"): Program {
  return buildProgram({ id: "sb", title: "store buffering", init: { x: 0, y: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.write("x", 1, access);
      t.read("y", "r1", access);
      t.print("r1", "r1");
    });
    m.spawn("t2", (t) => {
      t.write("y", 1, access);
      t.read("x", "r2", access);
      t.print("r2", "r2");
    });
    m.join("t1");
    m.join("t2");
  });
}

export function messagePassing(flagAccess: "plain" | "volatile"): Program {
  return buildProgram(
    { id: "mp", title: "message passing", init: { data: 0, flag: 0 } },
    (m) => {
      m.spawn("t1", (t) => {
        t.write("data", 42, "plain");
        t.write("flag", 1, flagAccess);
      });
      m.spawn("t2", (t) => {
        t.read("flag", "r1", flagAccess);
        t.read("data", "r2", "plain");
        t.print("r1", "r1");
        t.print("r2", "r2");
      });
      m.join("t1");
      m.join("t2");
    },
  );
}

export function monitorHandoff(): Program {
  return buildProgram({ id: "l6", title: "monitor", init: { x: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.sync("m", () => t.write("x", 1));
    });
    m.spawn("t2", (t) => {
      t.sync("m", () => t.read("x", "r1"));
      t.print("r1", "r1");
    });
    m.join("t1");
    m.join("t2");
  });
}

export function threadStart(): Program {
  return buildProgram({ id: "l7", title: "start", init: { x: 0 } }, (m) => {
    m.write("x", 5);
    m.spawn("t", (t) => {
      t.read("x", "r1");
      t.print("r1", "r1");
    });
    m.join("t");
  });
}

export function threadJoin(): Program {
  return buildProgram({ id: "l8", title: "join", init: { x: 0 } }, (m) => {
    m.spawn("t", (t) => t.write("x", 7));
    m.join("t");
    m.read("x", "r1");
    m.print("r1", "r1");
  });
}

export function dcl(refAccess: "plain" | "volatile"): Program {
  return buildProgram({ id: "dcl", title: "dcl", init: { field: 0, ref: 0 } }, (m) => {
    m.spawn("w", (t) => {
      t.write("field", 42);
      t.write("ref", 1, refAccess);
    });
    m.spawn("r", (t) => {
      t.read("ref", "r1", refAccess);
      t.read("field", "r2");
      t.print("r1", "r1");
      t.print("r2", "r2");
    });
    m.join("w");
    m.join("r");
  });
}

export function loadBuffering(): Program {
  return buildProgram({ id: "l11", title: "lb oota", init: { x: 0, y: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.read("x", "r1");
      t.write("y", { reg: "r1" });
      t.print("r1", "r1");
    });
    m.spawn("t2", (t) => {
      t.read("y", "r2");
      t.write("x", { reg: "r2" });
      t.print("r2", "r2");
    });
    m.join("t1");
    m.join("t2");
  });
}

export function monotonicFlag(): Program {
  return buildProgram({ id: "l12", title: "monotonic", init: { flag: 0 } }, (m) => {
    m.spawn("w", (t) => t.write("flag", 1, "volatile"));
    m.spawn("r", (t) => {
      t.read("flag", "r1", "volatile");
      t.read("flag", "r2", "volatile");
      t.print("r1", "r1");
      t.print("r2", "r2");
    });
    m.join("w");
    m.join("r");
  });
}

export function atomicCounter(): Program {
  return buildProgram({ id: "l13", title: "atomic", init: { count: 0 } }, (m) => {
    m.spawn("t1", (t) => t.fetchAdd("count", 1, "n1"));
    m.spawn("t2", (t) => t.fetchAdd("count", 1, "n2"));
    m.join("t1");
    m.join("t2");
    m.read("count", "count");
    m.print("count", "count");
  });
}

export function casRetry(): Program {
  return buildProgram({ id: "l14", title: "cas", init: { x: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.cas("x", 0, 1, "t1");
      t.print("t1", "t1");
    });
    m.spawn("t2", (t) => {
      t.cas("x", 0, 1, "t2");
      t.print("t2", "t2");
    });
    m.join("t1");
    m.join("t2");
  });
}

export function singleThread(): Program {
  return buildProgram({ id: "one", title: "one thread", init: { x: 0 } }, (m) => {
    m.write("x", 1);
    m.read("x", "r");
    m.print("x", "r");
  });
}

export function twoThreadsNoShare(): Program {
  return buildProgram({ id: "indep", title: "independent", init: { a: 0, b: 0 } }, (m) => {
    m.spawn("t1", (t) => {
      t.write("a", 1);
      t.read("a", "r1");
      t.print("r1", "r1");
    });
    m.spawn("t2", (t) => {
      t.write("b", 1);
      t.read("b", "r2");
      t.print("r2", "r2");
    });
    m.join("t1");
    m.join("t2");
  });
}
