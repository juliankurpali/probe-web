# Illustrated v3 plan

Goal: the stage is a lab bench. Every shape is a model snapshot. No invented values. No model or litmus edits.

## Palette

Keep paper `#f2f4f5`, ink `#15191d`, graphite `#4e5963` (AA), thread-a, thread-b, stale. Add:

- `--hb` happens-before strokes
- `--grid` graph-paper rules
- `--ledger` memory ledger wash
- `--cache` last-seen lane wash

No cream, no terracotta, no Google Fonts, no external assets.

## Stage pieces (step 3)

- `ThreadLanes` — one column per worker, phrase labels from `phrases.ts`
- `MemoryLedger` — current memory from the snapshot, stale mark from `stale.ts`
- `HbArrows` — SVG from `buildHappensBefore` edges only
- `CacheLanes` — last observed read per thread, from `snap.observed` plus `witness.rf` when present
- `Counterexample` — the failing witness order for `failOutcome`
- `Playback` — Play, Step, Reset, Skip, Replay; Home/End/R/S already in `keyboard.ts`

## Cold open (step 4)

First visit to a scene autoplays the `failOutcome` witness. Skip intro and Replay intro persist on schema 2. v1 documents migrate; applyPassed is kept.

## Scenes 1 and 2 (step 5)

Lost update and Visibility use the same bench. Copy stays as written; it already matches the enumerator.

## Proof (step 6)

e2e covers intro skip/replay, HB arrows in the DOM, keyboard Home/End. axe 0. Screenshots in `docs/design/after-v3/`.
