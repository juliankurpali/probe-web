import { describe, expect, it } from "vitest";
import { sceneDef } from "../../content/catalog.ts";
import { editsFromRows, initialRows, patchRows } from "../rows.ts";

const scene1 = sceneDef("01-lost-update")!;
const program = scene1.programs.broken!;

describe("apply rows", () => {
  it("starts as a plain program", () => {
    const rows = initialRows(program);
    const allowed = new Set(scene1.meta.apply.allowedEdits);
    expect(editsFromRows(rows, program, allowed)).toEqual({
      field: "plain",
      synchronized: false,
    });
  });

  it("maps atomic on one field row to the atomic program", () => {
    const rows = initialRows(program);
    const read = program.actions.find((a) => a.kind === "read" && a.target === "count");
    expect(read).toBeDefined();
    const next = patchRows(rows, program, read!.id, { atomic: true });
    const allowed = new Set(scene1.meta.apply.allowedEdits);
    expect(editsFromRows(next, program, allowed).field).toBe("atomic");
  });

  it("maps every field row to volatile together", () => {
    const rows = initialRows(program);
    const read = program.actions.find((a) => a.kind === "read" && a.target === "count");
    const next = patchRows(rows, program, read!.id, { access: "volatile" });
    const allowed = new Set(scene1.meta.apply.allowedEdits);
    expect(editsFromRows(next, program, allowed).field).toBe("volatile");
  });
});
