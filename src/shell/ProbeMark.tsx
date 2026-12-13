import styles from "./ProbeMark.module.css";

export function ProbeMark({ className }: { className?: string | undefined }) {
  return (
    <svg
      className={[styles.mark, className].filter(Boolean).join(" ")}
      viewBox="0 0 32 20"
      aria-hidden="true"
    >
      <rect x="11" y="5" width="10" height="10" className={styles.cell} />
      <path d="M 1 10 H 11" className={styles.a} />
      <path d="M 21 10 H 31" className={styles.b} />
    </svg>
  );
}