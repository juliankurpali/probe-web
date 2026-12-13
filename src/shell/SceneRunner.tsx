import { useEffect } from "react";
import { Apply } from "../beats/Apply.tsx";
import { BeatBar } from "../beats/BeatBar.tsx";
import { Experiment } from "../beats/Experiment.tsx";
import { Understand } from "../beats/Understand.tsx";
import { Verify } from "../beats/Verify.tsx";
import { Visualize } from "../beats/Visualize.tsx";
import { sceneDef } from "../content/catalog.ts";
import { copyForBeat } from "../content/markdown.ts";
import { anyWitness, traceLength, witnessFor } from "../model/witness.ts";
import { isUnlocked, useSession } from "../progress/store.ts";
import { BEAT_LABELS, sceneById } from "../scenes/index.ts";
import { Stage } from "../viz/Stage.tsx";
import styles from "./SceneRunner.module.css";

export function SceneRunner() {
  const sceneId = useSession((s) => s.sceneId);
  const beat = useSession((s) => s.beat);
  const step = useSession((s) => s.step);
  const playing = useSession((s) => s.playing);
  const progress = useSession((s) => s.progress);
  const stageProgramId = useSession((s) => s.stageProgramId);
  const stageOutcome = useSession((s) => s.stageOutcome);
  const showPo = useSession((s) => s.showPo);
  const togglePlay = useSession((s) => s.togglePlay);
  const stepBy = useSession((s) => s.stepBy);
  const resetStage = useSession((s) => s.resetStage);
  const skipToEnd = useSession((s) => s.skipToEnd);
  const finishBeat = useSession((s) => s.finishBeat);
  const shiftBeat = useSession((s) => s.shiftBeat);
  const setMaxStep = useSession((s) => s.setMaxStep);
  const advancePlay = useSession((s) => s.advancePlay);
  const scene = sceneById(sceneId);
  const def = sceneDef(sceneId);
  const locked = !isUnlocked(progress, sceneId);
  const preview = locked && beat === "experiment";
  const program = def?.programs[stageProgramId] ?? def?.programs[def.meta.brokenProgram];
  const witness = program
    ? (stageOutcome ? witnessFor(program, stageOutcome) : undefined) ?? anyWitness(program)
    : undefined;

  useEffect(() => {
    if (program && witness) setMaxStep(traceLength(program, witness));
  }, [program, witness, setMaxStep]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => advancePlay(), 400);
    return () => window.clearInterval(id);
  }, [playing, advancePlay]);

  const liveCopy = def ? copyForBeat(def.copy, beat) : "";

  return (
    <section>
      <h1 className={styles.title}>
        Scene {scene.order}: {scene.title}
      </h1>
      <BeatBar />
      {preview ? <p>This scene is locked. Experiment is a read-only preview.</p> : null}

      <div className={styles.layout}>
        <div>
          <div className={styles.live} aria-live="polite">
            {liveCopy ? <p>{liveCopy.split("\n\n")[0]}</p> : <p>{BEAT_LABELS[beat]}.</p>}
          </div>
          {def && beat === "understand" ? <Understand scene={def} /> : null}
          {def && beat === "visualize" ? <Visualize scene={def} /> : null}
          {def && beat === "experiment" ? <Experiment scene={def} /> : null}
          {def && beat === "apply" ? <Apply scene={def} /> : null}
          {def && beat === "verify" ? <Verify scene={def} /> : null}
          {!def ? (
            <p>This beat is empty. Scene content lands in a later phase.</p>
          ) : null}
          <div className={styles.bottom}>
            <button type="button" onClick={() => shiftBeat(-1)} disabled={beat === "understand"}>
              Previous beat
            </button>
            <button type="button" onClick={() => shiftBeat(1)} disabled={beat === "verify"}>
              Next beat
            </button>
            <button type="button" onClick={finishBeat}>
              Finish beat
            </button>
          </div>
        </div>
        <div>
          {program && witness ? (
            <Stage program={program} witness={witness} step={step} showPo={showPo} />
          ) : (
            <div className={styles.stage} role="img" aria-label="Empty stage. No thread actions yet.">
              <p>Pick a step to start the run.</p>
            </div>
          )}
          <p>
            Step {step}. {playing ? "Playing." : "Paused."}
          </p>
          <div className={styles.controls}>
            <button type="button" onClick={togglePlay}>
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => stepBy(1)}>
              Step
            </button>
            <button type="button" onClick={resetStage}>
              Reset
            </button>
            <button type="button" onClick={skipToEnd}>
              Skip
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
