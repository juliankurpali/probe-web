import { useEffect, useMemo, useState } from "react";
import type { SceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { buildTrace } from "../model/trace.ts";
import { anyWitness, witnessFor } from "../model/witness.ts";
import { useSession } from "../progress/store.ts";

export function Experiment({ scene }: { scene: SceneDef }) {
  const step = useSession((s) => s.step);
  const stepBy = useSession((s) => s.stepBy);
  const resetStage = useSession((s) => s.resetStage);
  const togglePlay = useSession((s) => s.togglePlay);
  const playing = useSession((s) => s.playing);
  const setStageView = useSession((s) => s.setStageView);
  const program = scene.programs[scene.meta.brokenProgram]!;
  const defaultOutcome = scene.meta.id === "01-lost-update" ? "count=1" : "r1=1,r2=0";
  const [outcome, setOutcome] = useState(defaultOutcome);
  const [note, setNote] = useState<string | null>(null);
  const witness = witnessFor(program, outcome) ?? anyWitness(program);
  const order = useMemo(
    () => (witness ? buildTrace(program, witness).order : []),
    [program, witness],
  );
  const workers = program.threads.filter((t) => t !== "main");
  const threadA = workers[0] ?? "t1";
  const threadB = workers[1] ?? "main";

  useEffect(() => {
    setStageView(scene.meta.brokenProgram, outcome, true);
  }, [scene, outcome, setStageView]);

  const stepThread = (thread: string) => {
    const nextId = order[step];
    const action = program.actions.find((a) => a.id === nextId);
    if (!action) {
      setNote("This run is finished.");
      return;
    }
    if (action.thread !== thread) {
      setNote(`Thread ${action.thread} is next in this run.`);
      return;
    }
    setNote(null);
    stepBy(1);
  };

  return (
    <div>
      <h2>Experiment</h2>
      {copyForBeat(scene.copy, "experiment")
        .split("\n\n")
        .map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}
      <p>
        {scene.meta.verify.explorePrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              const mapped = mapPrompt(scene, prompt);
              setOutcome(mapped);
              resetStage();
              setNote(`Looking for ${mapped}.`);
            }}
          >
            {prompt}
          </button>
        ))}
      </p>
      <p>
        <button type="button" onClick={() => stepThread(threadA)}>
          Step {threadA}
        </button>
        <button type="button" onClick={() => stepThread(threadB)}>
          Step {threadB}
        </button>
        <button type="button" onClick={togglePlay}>
          {playing ? "Pause auto" : "Auto"}
        </button>
      </p>
      {note ? <p>{note}</p> : null}
      {step >= order.length && witness ? <p>This run prints {witness.outcome}.</p> : null}
    </div>
  );
}

function mapPrompt(scene: SceneDef, prompt: string): string {
  const lower = prompt.toLowerCase();
  if (scene.meta.id === "01-lost-update") {
    if (lower.includes("is 1")) return "count=1";
    if (lower.includes("is 2")) return "count=2";
  }
  if (lower.includes("true") || lower.includes("false") || lower.includes("1 and then 0")) {
    return "r1=1,r2=0";
  }
  return scene.meta.id === "01-lost-update" ? "count=1" : "r1=0,r2=0";
}
