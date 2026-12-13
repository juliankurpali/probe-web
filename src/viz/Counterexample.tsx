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
    <ol className={styles.list} data-counterexample={failing ? "fail" : "run"}>
      <li className={styles.head}>
        {failing ? `Failing run ${witness.outcome}` : `This run ${witness.outcome}`}
      </li>
      {order.map((id, i) => {
        const action = byId.get(id);
        if (!action) return null;
        return (
          <li key={id} data-current={i === step - 1}>
            {i + 1}. {phraseForAction(action)}
          </li>
        );
      })}
    </ol>
  );
}
