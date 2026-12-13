# Changelog v3 (illustrated)

Branch `redesign/illustrated-v3`. No edits to `src/model` or litmus tests.

## Step 1

- `failOutcome` on the scene schema; validator checks it against the enumerator.
- Understand, Experiment, and Apply read that field. No scene-id ternary.
- Scene 2 fail outcome `r1=1,r2=0` confirmed by the model and a unit test.
- Stage is `role="region"`. Phrase labels live in `phrases.ts`.
- JitPanel is a CSS module and says “becomes”, not an arrow glyph.
- ESLint 10.17.0.

## Step 2

- `docs/design/PLAN-v3.md`
- Tokens: `--hb`, `--grid`, `--ledger`, `--cache` on the paper/ink/graphite palette.

## Step 3

- `ThreadLanes`, `MemoryLedger`, `HbArrows` (real happens-before edges), `CacheLanes`, `Counterexample`, `Playback`.
- Home resets. End skips.

## Step 4

- Cold-open autoplays the failing witness unless reduced motion.
- Skip intro / Replay intro. Progress schema 2 with v1 migration.

## Step 5

- Scene 1 and 2 copy name the failing runs the enumerator already allows.
- Lane phrases show snapshot values after the action has run.

## Apply row editor

Program rows are a table. Each field action has Access (plain / volatile / atomic) and a lock toggle. The Java preview and checker still map to existing programs. Failed checks show the counterexample trace.

## Step 6

- e2e for intro, arrows, Home/End. axe 0 on the intro path.
- Screenshots in `docs/design/after-v3/`.
