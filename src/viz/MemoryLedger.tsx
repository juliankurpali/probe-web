import { stalePhrase } from "./phrases.ts";
import styles from "./MemoryLedger.module.css";

export function MemoryLedger({
  memory,
  stale,
}: {
  memory: Record<string, number>;
  stale: string[];
}) {
  return (
    <div className={styles.ledger} data-pane="m">
      <p>Memory</p>
      {Object.entries(memory).map(([k, v]) => (
        <div key={k} className={styles.cell} data-stale={stale.includes(k)}>
          {stale.includes(k) ? <span className={styles.mark} aria-hidden="true" /> : null}
          {k} = {v}
          {stale.includes(k) ? ` (${stalePhrase(k)})` : ""}
        </div>
      ))}
    </div>
  );
}
