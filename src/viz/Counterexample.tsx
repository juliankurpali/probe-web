import type { Program, Witness } from "../model/types.ts";
import { phraseForAction } from "./phrases.ts";
import styles from "./Counterexample.module.css";

export function Counterexample({
  program,
  witness,
  order,
  step,
  failing,
}: {
  program: Program;
  witness: Witness;
  order: string[];
  step: number;
  failing: boolean;
}) {
  const byId = new Map(program.actions.map((a) => [a.id, a]));
  return (
    <div className={styles.strip} data-counterexample={failing ? "fail" : "run"}>
      <p className={styles.head}>
        {failing ? `Failing run ${witness.outcome}` : `This run ${witness.outcome}`}
      </p>
      <ol className={styles.steps}>
        {order.map((id, i) => {
          const action = byId.get(id);
          if (!action) return null;
          return (
            <li
              key={id}
              className={styles.pill}
              data-current={i === step - 1}
              data-past={i < step - 1}
              title={phraseForAction(action)}
            >
              {i + 1} {short(action.kind, action.thread)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function short(kind: string, thread: string): string {
  return `${thread} ${kind}`;
}
