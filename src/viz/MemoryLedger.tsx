import { stalePhrase } from "./phrases.ts";
import styles from "./MemoryLedger.module.css";

export function MemoryLedger({
  memory,
  stale,
  lastWritten,
}: {
  memory: Record<string, number>;
  stale: string[];
  lastWritten?: string | undefined;
}) {
  return (
    <div className={styles.ledger} data-pane="m">
      <p className={styles.title}>Memory</p>
      {Object.entries(memory).map(([k, v]) => (
        <div key={k} className={styles.cell} data-stale={stale.includes(k)} data-write={lastWritten === k}>
          <span className={styles.key}>{k}</span>
          <span className={styles.num}>{v}</span>
          {stale.includes(k) ? (
            <span className={styles.stale}>
              <span className={styles.mark} aria-hidden="true" />
              {stalePhrase(k)}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
