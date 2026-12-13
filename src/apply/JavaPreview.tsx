import type { SceneDef } from "../content/catalog.ts";
import { javaPreview, type ApplyEdits } from "./check.ts";
import styles from "./JavaPreview.module.css";

export function JavaPreview({ scene, edits }: { scene: SceneDef; edits: ApplyEdits }) {
  return (
    <pre className={styles.pre} tabIndex={0}>
      <code>{javaPreview(scene, edits)}</code>
    </pre>
  );
}
