import { useLayoutEffect, useState, type RefObject } from "react";
import { buildHappensBefore } from "../model/happensBefore.ts";
import type { Program, Witness } from "../model/types.ts";
import { drawableEdges, type HbPoint } from "./hbLayout.ts";
import { phraseForAction } from "./phrases.ts";
import styles from "./HbArrows.module.css";

export function HbArrows({
  program,
  witness,
  showPo,
  host,
  tick,
}: {
  program: Program;
  witness: Witness;
  showPo: boolean;
  host: RefObject<HTMLElement | null>;
  tick: number;
}) {
  const rel = buildHappensBefore(program, witness.syncOrder);
  const [points, setPoints] = useState<Map<string, HbPoint>>(() => new Map());
  const [box, setBox] = useState({ w: 1, h: 1 });

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const next = new Map<string, HbPoint>();
      el.querySelectorAll<HTMLElement>("[data-action-id]").forEach((node) => {
        const id = node.dataset.actionId;
        if (!id) return;
        const r = node.getBoundingClientRect();
        next.set(id, {
          id,
          thread: node.closest("[data-thread]")?.getAttribute("data-thread") ?? "",
          x: r.left - rect.left + r.width / 2,
          y: r.top - rect.top + r.height / 2,
        });
      });
      setPoints(next);
      setBox({ w: Math.max(1, rect.width), h: Math.max(1, rect.height) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [host, program, witness, tick]);

  const edges = drawableEdges(rel.edges, showPo, points);
  const cross = edges.filter((e) => {
    const a = points.get(e.from);
    const b = points.get(e.to);
    return Boolean(a && b && a.thread !== b.thread);
  });
  const byId = new Map(program.actions.map((a) => [a.id, a]));

  return (
    <>
      <svg
        className={styles.overlay}
        data-hb-arrows="true"
        width={box.w}
        height={box.h}
        viewBox={`0 0 ${box.w} ${box.h}`}
        aria-hidden="true"
      >
        <defs>
          <marker
            id="hb-head"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M 0 0 L 8 4 L 0 8 z" fill="var(--hb)" />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = points.get(e.from);
          const b = points.get(e.to);
          if (!a || !b) return null;
          const same = a.thread === b.thread;
          const x1 = a.x + (same ? -22 : 0);
          const x2 = b.x + (same ? -22 : 0);
          const midX = (x1 + x2) / 2 + (same ? -10 : 18);
          const d = `M ${x1} ${a.y} Q ${midX} ${(a.y + b.y) / 2} ${x2} ${b.y}`;
          return (
            <path
              key={`${e.from}-${e.to}-${e.rule}`}
              d={d}
              fill="none"
              stroke="var(--hb)"
              strokeWidth={same ? 1.75 : 2.5}
              markerEnd="url(#hb-head)"
            />
          );
        })}
      </svg>
      <p className={styles.caption}>
        {cross.length > 0
          ? `${cross.length} happens-before edges between threads.`
          : "No happens-before edge from one thread to the other."}
      </p>
      <details className={styles.list}>
        <summary>Happens-before edges</summary>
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
      </details>
    </>
  );
}
