import { describe, expect, it } from "vitest";
import type { Action } from "../../model/types.ts";
import { phraseForAction, stalePhrase } from "../phrases.ts";

const read: Action = {
  kind: "read",
  id: "r",
  thread: "t1",
  target: "count",
  access: "plain",
  into: "r1",
};

describe("phraseForAction", () => {
  it("names a pending read without inventing a value", () => {
    expect(phraseForAction(read)).toBe("t1 reads count");
  });

  it("uses the observed snapshot value when present", () => {
    expect(phraseForAction(read, { r: 0 })).toBe("t1 reads count as 0");
  });

  it("names a write without a made-up number", () => {
    const write: Action = {
      kind: "write",
      id: "w",
      thread: "t2",
      target: "count",
      access: "plain",
      value: 1,
    };
    expect(phraseForAction(write)).toBe("t2 writes count");
  });
});

describe("stalePhrase", () => {
  it("uses the documented stale-read wording", () => {
    expect(stalePhrase("flag")).toBe("stale read of flag");
  });
});
