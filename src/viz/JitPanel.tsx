import { effectiveMotion } from "../lib/reducedMotion.ts";
import { useSession } from "../progress/store.ts";

export function JitPanel() {
  const motion = useSession((s) => s.progress.settings.motion);
  const reduced = effectiveMotion(motion) === "reduced";
  return (
    <aside
      aria-label="What the compiler may do. This is not model output."
      style={{
        border: "1px dashed var(--graphite)",
        padding: "0.75rem",
        margin: "0.75rem 0",
      }}
    >
      <p>
        <strong>What the compiler may do.</strong> This is not model output.
      </p>
      <p>
        A racy loop <code>while (!flag) {"{}"}</code> may be rewritten as a read
        hoisted out of the loop, then <code>while (true)</code>.
      </p>
      <p
        style={{
          fontFamily: "var(--font-code)",
          transition: reduced ? "opacity 120ms linear" : "opacity 200ms var(--ease-move)",
        }}
      >
        {reduced ? "if (!flag) while (true) {}" : "while (!flag) {}  →  if (!flag) while (true) {}"}
      </p>
    </aside>
  );
}
