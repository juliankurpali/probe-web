import { buildHappensBefore } from "../model/happensBefore.ts";
import type { Program, Witness } from "../model/types.ts";
import { drawableEdges, hbPoints } from "./hbLayout.ts";
import { phraseForAction } from "./phrases.ts";
import styles from "./HbArrows.module.css";

export function HbArrows({
  program,
  witness,
  showPo,
}: {
  program: Program;
  witness: Witness;
  showPo: boolean;
}) {
  const rel = buildHappensBefore(program, witness.syncOrder);
  const points = hbPoints(program);
  const edges = drawableEdges(rel.edges, showPo, points);
  const byId = new Map(program.actions.map((a) => [a.id, a]));
  const width = Math.max(160, [...points.values()].reduce((m, p) => Math.max(m, p.x), 0) + 40);
  const height = Math.max(48, [...points.values()].reduce((m, p) => Math.max(m, p.y), 0) + 24);

  return (
    <div className={styles.wrap} data-hb-arrows="true">
      <p>Happens-before</p>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${edges.length} happens-before edges from the model.`}
      >
        {edges.map((e) => {
          const a = points.get(e.from);
          const b = points.get(e.to);
          if (!a || !b) return null;
          return (
            <line
              key={`${e.from}-${e.to}-${e.rule}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="var(--hb)"
              strokeWidth="2"
            />
          );
        })}
      </svg>
      <ul>
        {edges.map((e) => {
          const from = byId.get(e.from);
          const to = byId.get(e.to);
          if (!from || !to) return null;
          return (
            <li key={`${e.from}-${e.to}-${e.rule}`}>
              {phraseForAction(from)} happens-before {phraseForAction(to)} ({e.rule})
            </li>
          );
        })}
      </ul>
    </div>
  );
}
