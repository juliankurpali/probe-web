import { useSession } from "../progress/store.ts";
import styles from "./HelpOverlay.module.css";

const ROWS: { key: string; action: string }[] = [
  { key: "Space", action: "Play or pause the stage" },
  { key: "Right arrow", action: "Step forward one action" },
  { key: "Left arrow", action: "Step back one action" },
  { key: "Shift + Right or Left", action: "Next or previous page" },
  { key: "R", action: "Reset the stage to step 0" },
  { key: "S", action: "Skip the current animation to its final snapshot" },
  { key: "Home", action: "Reset the stage to step 0" },
  { key: "End", action: "Skip to the final snapshot" },
  { key: "Enter", action: "Activate the focused control" },
  { key: "Escape", action: "Close an overlay" },
  { key: "?", action: "Open this help overlay" },
  { key: "1 to 9", action: "On a scene list, open lesson N if it is unlocked" },
];

export function HelpOverlay() {
  const open = useSession((s) => s.helpOpen);
  const setHelp = useSession((s) => s.setHelp);
  const setIntro = useSession((s) => s.setIntro);
  if (!open) return null;

  return (
    <div className={styles.scrim} role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div className={styles.panel}>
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
