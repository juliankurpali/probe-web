import { useSession } from "../progress/store.ts";

const ROWS: { key: string; action: string }[] = [
  { key: "Space", action: "Play or pause the stage" },
  { key: "Right arrow", action: "Step forward one action" },
  { key: "Left arrow", action: "Step back one action" },
  { key: "Shift + Right or Left", action: "Next or previous beat" },
  { key: "R", action: "Reset the stage to step 0" },
  { key: "S", action: "Skip the current animation to its final snapshot" },
  { key: "Home", action: "Reset the stage to step 0" },
  { key: "End", action: "Skip to the final snapshot" },
  { key: "Enter", action: "Activate the focused control" },
  { key: "Escape", action: "Close an overlay" },
  { key: "?", action: "Open this help overlay" },
  { key: "1 to 8", action: "On the map, open scene N if it is unlocked" },
];

export function HelpOverlay() {
  const open = useSession((s) => s.helpOpen);
  const setHelp = useSession((s) => s.setHelp);
  const setIntro = useSession((s) => s.setIntro);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
      style={{
        position: "fixed",
        inset: 0,
        background: "color-mix(in srgb, var(--ink) 40%, transparent)",
        display: "grid",
        alignItems: "start",
        justifyItems: "center",
        padding: "1rem",
        overflow: "auto",
      }}
    >
      <div
        style={{
          background: "var(--paper)",
          color: "var(--ink)",
          maxWidth: "36rem",
          width: "100%",
          maxHeight: "90vh",
          overflow: "auto",
          padding: "1.25rem",
          border: "1px solid var(--ink)",
        }}
      >
        <h2 id="help-title">Keys</h2>
        <p>
          <button type="button" onClick={() => setHelp(false)}>
            Close help
          </button>
        </p>
        <table>
          <caption className="visually-hidden">Keyboard shortcuts</caption>
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.key}</th>
                <td>{row.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <button
            type="button"
            onClick={() => {
              setHelp(false);
              setIntro(true);
            }}
          >
            Read the intro
          </button>
        </p>
      </div>
    </div>
  );
}
