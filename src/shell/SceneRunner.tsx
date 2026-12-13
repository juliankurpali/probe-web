import { useEffect } from "react";
import { Apply } from "../beats/Apply.tsx";
import { BeatBar } from "../beats/BeatBar.tsx";
import { Experiment } from "../beats/Experiment.tsx";
import { Understand } from "../beats/Understand.tsx";
import { Verify } from "../beats/Verify.tsx";
import { Visualize } from "../beats/Visualize.tsx";
import { sceneDef } from "../content/catalog.ts";
import { buildTrace } from "../model/trace.ts";
import { anyWitness, traceLength, witnessFor } from "../model/witness.ts";
import { isUnlocked, useSession } from "../progress/store.ts";
import { BEAT_LABELS, BEATS, sceneById } from "../scenes/index.ts";
import { lessonGoal } from "../beats/lessonGoals.ts";
import { effectiveMotion } from "../lib/reducedMotion.ts";
import { topicForScene } from "../topics/index.ts";
import { Playback } from "../viz/Playback.tsx";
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
  const setMaxStep = useSession((s) => s.setMaxStep);
  const advancePlay = useSession((s) => s.advancePlay);
  const replayStage = useSession((s) => s.replayStage);
  const motion = useSession((s) => s.progress.settings.motion);
  const introSeen = useSession((s) => Boolean(s.progress.intros[sceneId]?.seen));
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
    if (effectiveMotion(motion) === "reduced") return;
    if (beat === "visualize") {
      replayStage();
      return;
    }
    if (beat === "understand" && !introSeen) replayStage();
  }, [beat, sceneId, motion, replayStage, introSeen]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      advancePlay();
    }, 700);
    return () => window.clearInterval(id);
  }, [playing, advancePlay]);

  const nextId =
    program && witness ? buildTrace(program, witness).order[step] : undefined;
  const nextThread = program?.actions.find((a) => a.id === nextId)?.thread;

  const liveLabel = BEAT_LABELS[beat];
  const topic = topicForScene(sceneId);
  const showStage = true;

  const stageBlock = (
    <div className={styles.stageCol}>
      {program && witness ? (
        <Stage
          program={program}
          witness={witness}
          step={step}
          showPo={showPo}
          failOutcome={def ? def.meta.failOutcome : undefined}
        />
      ) : (
        <div className={styles.stage} role="region" aria-label="Empty stage. No thread actions yet.">
          <p>Pick a step to start the run.</p>
        </div>
      )}
      <Playback nextThread={nextThread} />
    </div>
  );

  const copyBlock = (
    <div className={styles.copyCol}>
      <div className={`${styles.live} visually-hidden`} aria-live="polite">
        <p>{liveLabel}.</p>
      </div>
      {preview ? <p className={styles.preview}>This scene is locked. Experiment is a read-only preview.</p> : null}
      {def && beat === "understand" ? <Understand scene={def} /> : null}
      {def && beat === "visualize" ? <Visualize scene={def} /> : null}
      {def && beat === "experiment" ? <Experiment scene={def} /> : null}
      {def && beat === "apply" ? <Apply scene={def} /> : null}
      {def && beat === "verify" ? <Verify scene={def} /> : null}
      {!def ? (
        <p className={styles.preview}>This beat is empty. Scene content lands in a later phase.</p>
      ) : null}
    </div>
  );

  return (
    <section className={styles.run} data-track={topic.id}>
      <header className={styles.head}>
        <h1 className={styles.title}>{scene.title}</h1>
        <p className={styles.pageLabel}>
          Page {BEATS.indexOf(beat) + 1} of {BEATS.length}
        </p>
        {lessonGoal(sceneId, beat) ? <p className={styles.goal}>{lessonGoal(sceneId, beat)}</p> : null}
      </header>

      <div className={styles.layout}>
        {showStage ? stageBlock : null}
        {copyBlock}
      </div>
      <BeatBar />
    </section>
  );
}