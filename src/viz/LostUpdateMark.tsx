import styles from "./LostUpdateMark.module.css";

export function LostUpdateMark({ reduced = false }: { reduced?: boolean }) {
  return (
    <svg
      className={styles.mark}
      viewBox="0 0 240 120"
      role="img"
      aria-label="Two threads both read 0 and both write 1. One increment is lost."
      data-reduced={reduced}
    >
      <rect x="96" y="42" width="48" height="36" className={styles.cell} />
      <text x="120" y="64" textAnchor="middle" className={styles.value}>
        1
      </text>
      <text x="120" y="88" textAnchor="middle" className={styles.addr}>
        count
      </text>
      <path className={styles.trailA} d="M 12 28 H 96" />
      <path className={styles.trailB} d="M 228 28 H 144" />
      <text x="20" y="22" className={styles.capA}>
        T1
      </text>
      <text x="210" y="22" className={styles.capB}>
        T2
      </text>
      <text x="120" y="112" textAnchor="middle" className={styles.lost}>
        one increment lost
      </text>
    </svg>
  );
}
