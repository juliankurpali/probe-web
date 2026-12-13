import type { Program } from "../model/types.ts";
import { phraseForAction } from "../viz/phrases.ts";
import type { RowEdit } from "./rows.ts";
import { fieldTarget, patchRows } from "./rows.ts";
import styles from "./ProgramEditor.module.css";

export function ProgramEditor({
  program,
  rows,
  allowed,
  onChange,
}: {
  program: Program;
  rows: RowEdit[];
  allowed: Set<string>;
  onChange: (rows: RowEdit[]) => void;
}) {
  const byId = new Map(program.actions.map((a) => [a.id, a]));
  return (
    <table className={styles.table}>
      <caption>Program rows</caption>
      <thead>
        <tr>
          <th scope="col">Thread</th>
          <th scope="col">Action</th>
          <th scope="col">Access</th>
          {allowed.has("synchronized") ? <th scope="col">Lock</th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const action = byId.get(row.id);
          if (!action) return null;
          const phrase = phraseForAction(action);
          const target = fieldTarget(action);
          const accessValue = row.atomic ? "atomic" : row.access;
          return (
            <tr key={row.id}>
              <td>{action.thread}</td>
              <td>{phrase}</td>
              <td>
                {target ? (
                  <label>
                    <span className="visually-hidden">Access for {phrase}</span>
                    <select
                      aria-label={`Access for ${phrase}`}
                      value={accessValue}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "atomic") {
                          onChange(patchRows(rows, program, row.id, { atomic: true }));
                          return;
                        }
                        if (v === "plain" || v === "volatile") {
                          onChange(
                            patchRows(rows, program, row.id, { access: v, atomic: false }),
                          );
                        }
                      }}
                    >
                      <option value="plain">plain</option>
                      {allowed.has("volatile") ? <option value="volatile">volatile</option> : null}
                      {allowed.has("atomic") ? <option value="atomic">atomic</option> : null}
                    </select>
                  </label>
                ) : (
                  "—"
                )}
              </td>
              {allowed.has("synchronized") ? (
                <td>
                  {target ? (
                    <label>
                      <input
                        type="checkbox"
                        aria-label={`Lock ${phrase}`}
                        checked={row.synchronized}
                        onChange={(e) =>
                          onChange(
                            patchRows(rows, program, row.id, { synchronized: e.target.checked }),
                          )
                        }
                      />{" "}
                      synchronized
                    </label>
                  ) : (
                    "—"
                  )}
                </td>
              ) : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
