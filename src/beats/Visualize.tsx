import { useEffect, useMemo, useState } from "react";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { enumerateOutcomes, outcomeList } from "../model/enumerate.ts";
import { RULES } from "../model/rules.ts";
import { anyWitness } from "../model/witness.ts";
import { useSession } from "../progress/store.ts";
import panelStyles from "./BeatPanel.module.css";
import { RULE_BLURBS } from "./ruleBlurbs.ts";
import styles from "./Visualize.module.css";

export function Visualize({ scene }: { scene: SceneDef }) {
  const setStageView = useSession((s) => s.setStageView);
  const [on, setOn] = useState<Record<string, boolean>>({
    po: true,
    start: true,
    join: true,
  });
  const [atomic, setAtomic] = useState(false);
  const programId = pickProgram(scene, on, atomic);
  const program = scene.programs[programId];
  const enumerated = useMemo(
    () => (program ? enumerateOutcomes(program) : null),
    [program],
  );
  const outcomes = enumerated ? outcomeList(enumerated) : [];
  const copy = copyForBeat(scene.copy, "visualize");
  const broken = scene.programs[scene.meta.brokenProgram];
  const brokenSet = useMemo(
    () => (broken ? new Set(outcomeList(enumerateOutcomes(broken))) : new Set<string>()),
    [broken],
  );

  useEffect(() => {
    const w = program ? anyWitness(program) : undefined;
    if (w) setStageView(programId, w.outcome, Boolean(on.po));
  }, [program, programId, on.po, setStageView]);

  return (
    <div className={panelStyles.panel}>
      <h2>Visualize</h2>
      <p className={styles.hint}>Use the stage above. Toggle a rule, then read how the outcome list changes.</p>
      <div className={panelStyles.prose}>
        {copy.split("\n\n").map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}
      </div>
      <fieldset className={styles.rules}>
        <legend>Memory rules to include</legend>
        {RULES.map((rule) => (
          <div key={rule.id} className={styles.rule}>
            <label>
              <input
                type="checkbox"
                checked={Boolean(on[rule.id])}
                onChange={() => setOn((s) => ({ ...s, [rule.id]: !s[rule.id] }))}
              />{" "}
              {rule.label}
              <span className={styles.cite}> ({rule.source})</span>
            </label>
            <p>{RULE_BLURBS[rule.id]}</p>
          </div>
        ))}
        {scene.meta.id === "01-lost-update" ? (
          <div className={styles.rule}>
            <label>
              <input type="checkbox" checked={atomic} onChange={() => setAtomic((v) => !v)} /> atomic
              increment
            </label>
            <p>Treat the increment as one atomic step in the model.</p>
          </div>
        ) : null}
      </fieldset>
      <h3 className={styles.outHead}>Outcomes for this program</h3>
      <ul className={styles.outcomes}>
        {unionOutcomes(scene, outcomes, brokenSet).map((o) => (
          <li key={o} data-allowed={outcomes.includes(o)}>
            {o}: {outcomes.includes(o) ? "allowed" : "not with these rules"}
          </li>
        ))}
      </ul>
    </div>
  );
}

function pickProgram(scene: SceneDef, on: Record<string, boolean>, atomic: boolean): string {
  if (scene.meta.id === "01-lost-update") {
    if (atomic) return "atomic";
    if (on["unlock-lock"]) return "synced";
    if (on.volatile) return "volatile";
    return "broken";
  }
  if (on.volatile || on["volatile-read"]) return "volatile";
  if (on["unlock-lock"]) return "synced";
  return "broken";
}

function unionOutcomes(scene: SceneDef, allowed: string[], broken: Set<string>): string[] {
  const all = new Set([...allowed, ...broken]);
  for (const exp of scene.meta.expected) {
    for (const o of exp.mustContain) all.add(o);
    for (const o of exp.mustExclude) all.add(o);
  }
  return [...all].sort();
}