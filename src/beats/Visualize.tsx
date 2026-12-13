import { useEffect, useMemo, useState } from "react";
import type { SceneDef } from "../content/catalog.ts";
import { enumerateOutcomes, outcomeList } from "../model/enumerate.ts";
import { buildTrace } from "../model/trace.ts";
import type { Program, Witness } from "../model/types.ts";
import { anyWitness, witnessFor } from "../model/witness.ts";
import { effectiveMotion } from "../lib/reducedMotion.ts";
import { staleOnSnapshot } from "../viz/stale.ts";
import { useSession } from "../progress/store.ts";
import panelStyles from "./BeatPanel.module.css";
import styles from "./Visualize.module.css";

interface Lens {
  id: string;
  title: string;
  body: string;
  outcome: string;
}

export function Visualize({ scene }: { scene: SceneDef }) {
  const setStageView = useSession((s) => s.setStageView);
  const seek = useSession((s) => s.seek);
  const replayStage = useSession((s) => s.replayStage);
  const motion = useSession((s) => s.progress.settings.motion);
  const lenses = lensesFor(scene);
  const [id, setId] = useState(lenses[0]?.id ?? scene.meta.brokenProgram);
  const lens = lenses.find((l) => l.id === id) ?? lenses[0];
  const program = lens ? scene.programs[lens.id] : undefined;
  const enumerated = useMemo(
    () => (program ? enumerateOutcomes(program) : null),
    [program],
  );
  const outcomes = enumerated ? outcomeList(enumerated) : [];

  const lensId = lens?.id;
  const lensOutcome = lens?.outcome;

  useEffect(() => {
    if (!program || !lensId || !lensOutcome) return;
    const witness = witnessFor(program, lensOutcome) ?? anyWitness(program);
    if (!witness) return;
    setStageView(lensId, witness.outcome, true);
    if (effectiveMotion(motion) === "reduced") seek(cueStep(program, witness));
    else replayStage();
  }, [program, lensId, lensOutcome, setStageView, seek, replayStage, motion]);

  return (
    <div className={panelStyles.panel}>
      <h2>Visualize</h2>
      <p className={styles.hint}>Switch the program. The picture jumps to the moment that version is about.</p>
      <div className={styles.lenses} role="radiogroup" aria-label="Program version">
        {lenses.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={item.id === id}
            className={item.id === id ? styles.on : styles.off}
            onClick={() => setId(item.id)}
          >
            <span className={styles.title}>{item.title}</span>
            <span className={styles.body}>{item.body}</span>
          </button>
        ))}
      </div>
      <p className={styles.outcomes}>
        Allowed endings
        {outcomes.length ? `: ${outcomes.join(", ")}` : ": none yet"}
        {lens ? `. The stage is showing ${lens.outcome}.` : ""}
      </p>
    </div>
  );
}

function cueStep(program: Program, witness: Witness): number {
  const trace = buildTrace(program, witness);
  for (let i = 1; i < trace.snapshots.length; i++) {
    const snap = trace.snapshots[i];
    if (snap && staleOnSnapshot(program, trace, snap).length > 0) return i;
  }
  return Math.max(0, trace.snapshots.length - 1);
}

function lensesFor(scene: SceneDef): Lens[] {
  if (scene.meta.id === "01-lost-update") {
    return [
      {
        id: "broken",
        title: "Plain count++",
        body: "Read, add one, write. Another thread can read the same old value.",
        outcome: "count=1",
      },
      {
        id: "volatile",
        title: "Volatile only",
        body: "The write is published. The increment is still two steps, so 1 can remain.",
        outcome: "count=1",
      },
      {
        id: "synced",
        title: "Lock the increment",
        body: "The other thread waits until this increment finishes.",
        outcome: "count=2",
      },
      {
        id: "atomic",
        title: "Atomic increment",
        body: "Read and write are one step. A lost total is gone.",
        outcome: "count=2",
      },
    ];
  }
  if (scene.meta.id === "02-visibility") {
    return [
      {
        id: "broken",
        title: "Plain flag",
        body: "The worker may keep reading false after main writes true.",
        outcome: scene.meta.failOutcome,
      },
      {
        id: "volatile",
        title: "Volatile flag",
        body: "A later read of the flag sees the write. The stale pair drops out.",
        outcome: "r1=1,r2=1",
      },
      {
        id: "synced",
        title: "Same lock",
        body: "The write and both reads take one lock. The stale pair drops out.",
        outcome: "r1=1,r2=1",
      },
    ];
  }
  return [
    {
      id: "broken",
      title: "Read before join",
      body: "Main can print 0. The child's write is not ordered yet.",
      outcome: scene.meta.failOutcome,
    },
    {
      id: scene.meta.fixedProgram ?? "fixed",
      title: "Join, then read",
      body: "Join happens-before the read. The print is 42.",
      outcome:
        scene.meta.expected.find((e) => e.program === scene.meta.fixedProgram)?.mustContain[0] ??
        "r1=42",
    },
  ];
}