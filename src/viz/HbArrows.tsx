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
          if (a.thread === b.thread) return null;
          const d = `M ${a.x} ${a.y} C ${a.x} ${(a.y + b.y) / 2}, ${b.x} ${(a.y + b.y) / 2}, ${b.x} ${b.y}`;
          return (
            <path
              key={`${e.from}-${e.to}-${e.rule}`}
              d={d}
              fill="none"
              stroke="var(--hb)"
              strokeWidth={2.5}
              markerEnd="url(#hb-head)"
            />
          );
        })}
      </svg>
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
