import { effectiveMotion } from "../lib/reducedMotion.ts";
import { useSession } from "../progress/store.ts";
import styles from "./JitPanel.module.css";

export function JitPanel() {
  const motion = useSession((s) => s.progress.settings.motion);
  const reduced = effectiveMotion(motion) === "reduced";
  return (
    <aside className={styles.panel} aria-label="What the compiler may do. This is not model output.">
      <p>
        <strong>What the compiler may do.</strong> This is not model output.
      </p>
      <p>
        A racy loop <code>while (!flag) {"{}"}</code> may be rewritten as a read hoisted out of the
        loop, then <code>while (true)</code>.
      </p>
      <div className={styles.split} data-reduced={reduced}>
        <pre tabIndex={0}>
          <code>while (!flag) {"{}"}</code>
        </pre>
        <pre className={styles.rewritten} tabIndex={0}>
          <code>if (!flag) while (true) {"{}"}</code>
        </pre>
      </div>
    </aside>
  );
}
