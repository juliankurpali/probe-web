import type { Edge } from "../model/happensBefore.ts";
import type { Program } from "../model/types.ts";

export type HbPoint = { id: string; x: number; y: number; thread: string };

export function hbPoints(program: Program): Map<string, HbPoint> {
  const workers = program.threads.filter((t) => t !== "main");
  const map = new Map<string, HbPoint>();
  workers.forEach((thread, col) => {
    program.actions
      .filter((a) => a.thread === thread)
      .forEach((action, row) => {
        map.set(action.id, { id: action.id, thread, x: col * 80 + 24, y: row * 28 + 16 });
      });
  });
  return map;
}

export function drawableEdges(edges: Edge[], showPo: boolean, points: Map<string, HbPoint>): Edge[] {
  return edges.filter((e) => {
    if (!showPo && e.rule === "po") return false;
    return points.has(e.from) && points.has(e.to);
  });
}
