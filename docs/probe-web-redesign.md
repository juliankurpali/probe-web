# Probe Web: Redesign Instructions

Version 1.0. Scope: one chapter, the Java Memory Model (JMM). Target: a static web app, used by one person first.

This document is written so that you, or an AI coding agent in Cursor or Claude Code, can follow it step by step. Each phase ends with an exit criterion. Do not start a phase until the previous one meets its criterion.

---

## 0. How to use this document

- Read sections 1 to 4 once, end to end. They hold the decisions everything else depends on.
- Work through sections 5 to 9 in order when building. They define what to create.
- Section 10 is the deletion plan. Run it first, before any new code.
- Section 14 lists the skills and study material. Section 15 is the phase plan. Appendix A has prompts you can paste into an agent.
- Anything marked **Decision** is settled. Anything marked **Open** needs your answer before the phase that depends on it.

---

## 1. Goals and non-goals

### Goals

1. Teach the JMM through scenes that start from a failure, not a definition.
2. Make every concept visible: an animation or diagram that is driven by the same model the reader can step through.
3. Let the reader predict outcomes before the model reveals them, and make wrong predictions the most memorable moment.
4. Make the reader able to repair a broken program and to break a correct one on purpose, with a clear explanation.
5. Run on any device with a browser: phone, tablet, laptop.
6. Work fully offline after the first load.
7. Keep the codebase small enough that one person can maintain it.

### Non-goals (do not build these)

- No backend server, no database, no accounts, no login.
- No running real Java in the browser or on a server. No JVM, no WebAssembly JVM, no Docker sandbox.
- No new topics. The app teaches the JMM chapter only until you approve the design.
- No multiple-choice quizzes with random questions. Verify is prediction, not quizzing.
- No streaks, points, daily goals, leaderboards, or badges.
- No ads, analytics, or third-party trackers.
- No video production in v1. Animations are generated from the model.
- No native mobile app. The web app is the only client.

---

## 2. Decisions (settled)

| # | Decision | Source |
|---|---|---|
| D1 | Platform is a static web app. The SwiftUI iOS app is archived, not built. | "We could move to a web" |
| D2 | Apply does not run Java. It checks programs against the model. | "No one cares about running Java" |
| D3 | The simulator stays as infrastructure. The reader sees animations of the same runs, with step controls. | "Show me with animations how things break" |
| D4 | No backend. Progress is stored in the browser. | "I don't understand why we need backend" |
| D5 | Multiple choice is removed. Verify uses predictions and "break it on purpose." | "Not just random questions with alternatives" |
| D6 | One chapter (JMM) until the design is approved. | "That will be our only topic" |
| D7 | Single user first. Sharing is a later decision. Any device. | "I will use it first, then decide to share" |
| D8 | The product name stays **Probe**. | "Probe is okay" |
| D9 | Each scene is anchored in a real-world story with a source link. | Section 1 of the design answer |
| D10 | Scene 8 uses your own real incident if you provide one. Otherwise it uses a sourced public incident. | Open, see section 16 |

### Open decisions

| # | Question | Default if you say nothing |
|---|---|---|
| O1 | Confirm the eight scenes in section 7. | Use the eight as written. |
| O2 | Provide one real concurrency bug you hit or saw, for scene 8. | Use a public case study. |
| O3 | Hosting: Cloudflare Pages, Netlify, or GitHub Pages. | Cloudflare Pages. |
| O4 | Keep the SwiftUI app runnable during the transition, or archive it immediately. | Archive immediately (section 10). |

---

## 3. Design direction

This section follows the frontend-design guidance: a deliberate point of view, one memorable element, and no template defaults.

### 3.1 What we are avoiding

- Cream paper with a terracotta accent. It is the most common AI-generated palette, and it clashes with the subject.
- A near-black background with one acid-green accent.
- The SaaS card grid: identical rounded cards with the same shadow on each.
- Tracked-out all-caps eyebrow labels above headings.
- Middle-dot meta strings ("Concurrency · JMM · Java 21").
- Gradient washes as decoration.
- Arrows appended to every link.
- Fade-and-slide-up on every section.
- Numbered markers (01, 02, 03) unless the content is truly a sequence. The chapter map is a sequence, so numbers are allowed there only.

### 3.2 Concept

The app feels like a **lab bench with a notebook**. The stage is a clean, cool-grey surface where threads run as lanes and memory is a column, like a diagram drawn on graph paper. The text sits beside it like lab notes. Color is used for meaning only: each thread has its own color, and stale values have a warning color. Nothing else is colored.

The one memorable element is the **stale value**. When the wrong value appears, the number in memory flashes in the stale color and stays marked. The whole app is built to make that moment land.

### 3.3 Color tokens (named)

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | #F2F4F5 | #101418 | Page background |
| `ink` | #15191D | #E8ECEF | Body text |
| `graphite` | #6B7680 | #8C98A3 | Arrows, rules, secondary text |
| `thread-a` | #2B5FD9 | #7AA6FF | Thread A lane and actions |
| `thread-b` | #C9742A | #F0A662 | Thread B lane and actions |
| `stale` | #B3261E | #FF8A80 | Stale or forbidden values, warnings |

Contrast: every text token must reach WCAG 2.2 AA (4.5:1 for body, 3:1 for large text and UI). Check with axe-core and the contrast checker in the browser devtools.

Meaning is never carried by color alone. A stale value also gets a label ("stale read"), a dashed border, and an icon.

### 3.4 Typography

- **Display and headings:** Source Serif 4, weights 500 and 700. Used at large sizes to give the page a voice.
- **Body and UI:** Atkinson Hyperlegible, weights 400 and 700. Chosen for legibility. Body is 18px minimum on mobile.
- **Code:** JetBrains Mono, used only for code and for the Java lines shown in scenes.

Three families are allowed here because code needs its own face. Do not add more.

Type scale (desktop, px): 44 / 32 / 24 / 20 / 18 / 16. Line length for prose: 68 characters maximum. Serif body text is not used, so line-height for body is 1.55.

### 3.5 Layout

The scene runner has two regions. Text sits left, the stage sits right. Everything is left-aligned. Nothing is centered except the loading state.

```
Desktop (1200px+)
+----------------------------------------------------------------+
| Map   Scene 1: Lost update            Understand Visualize ... |
+-------------------------+--------------------------------------+
| Narration (68ch max)    |  Stage                               |
|                         |  +-------------------------------+   |
| Two threads add 1 to    |  | Thread A  | Memory          |   |
| one counter. Watch what |  |  read 0   | count = 0       |   |
| happens to the second.  |  |  write 1  |                 |   |
|                         |  | Thread B  |                 |   |
| [Next]  [Back]          |  |  read 0   |                 |   |
|                         |  +-------------------------------+   |
|                         |  [Play] [Step] [Reset] [Skip]        |
+-------------------------+--------------------------------------+

Phone (under 720px)
+-----------------------------------+
| Map    Scene 1    Beat 1 of 5     |
+-----------------------------------+
| Stage (lanes become tabs)         |
|  [Thread A] [Thread B] [Memory]   |
+-----------------------------------+
| Narration                         |
+-----------------------------------+
| [Back]   [Play]   [Next]          |
+-----------------------------------+
```

### 3.6 Motion principles

Motion is used in three places only:

1. **Cause and effect.** A write lands in memory, a lock is taken, an arrow appears, a reorder becomes impossible. Every animation shows a change in the model state.
2. **Response to the reader.** Opening a panel, toggling a rule, or submitting a prediction moves something to show what changed.
3. **One orchestrated moment per scene.** The stale value appears with a single short emphasis. No other decoration.

Durations: 200 ms for state changes, 350 ms for moving a block between lanes, 600 ms maximum for the stale emphasis. Easing: `cubic-bezier(0.2, 0, 0, 1)` for movement, linear for playback time.

Under `prefers-reduced-motion: reduce`, movement becomes a cross-fade of 120 ms, and playback never starts by itself.

### 3.7 Voice and copy rules

These follow the frontend-design guidance on writing.

- Sentence case everywhere. No all-caps labels.
- Active voice for buttons: "Run to end," "Step Thread B," "Check my fix." Not "Submit," not "Continue."
- The same action keeps the same name. If the button says "Check my fix," the result panel says "Checked your fix," not "Done."
- Errors say what happened and what to do. "Thread A's write is not ordered before Thread B's read. Add a `volatile` to `ready`, or put both accesses inside the same lock." Errors never apologize.
- Empty states are invitations: "Pick a step to start the run."
- Narration is short. One idea per paragraph. Maximum 4 sentences per paragraph.
- Write for the reader as an engineer. Do not use "simply," "just," or "obviously."
- The tone is calm and direct. Failure is described as information: "This is the bug. Let's see why it happens."

---

## 4. Principles that govern every change

Write these into `AGENTS.md` at the repository root (section 6.2). Every contributor, human or AI, must follow them.

1. **The model is the source of truth.** Anything the UI shows about allowed outcomes comes from the model. The UI never hard-codes an outcome.
2. **Litmus tests must pass.** If a litmus test fails, fix the model or the test expectation with a written justification. Never delete a failing test.
3. **Motion shows state.** An animation may only display values present in a trace snapshot. It may not invent a value or a lane state.
4. **Every scene says what the model covers.** Each scene has a "What this model covers" note and a "What it doesn't" note.
5. **No backend calls.** The build fails if a `fetch` to any host other than the bundled assets appears in the source.
6. **No new topics** without an explicit instruction from the owner.
7. **Accessibility is part of done.** A feature is not finished until its keyboard path, screen reader text, and reduced-motion behavior exist and pass tests.
8. **Small files.** No file over 300 lines. Split by responsibility.

---

## 5. What the app teaches: the chapter

The chapter is **eight scenes**. A scene answers one question about a real failure. Each scene has five beats: Understand, Visualize, Experiment, Apply, Verify. A scene takes 12 to 15 minutes. A session is one or two scenes.

The chapter opens with a short intro card (not a scene) that explains the rule of the app: "You'll see code fail, learn why, then fix it. The model shows what Java allows. It is a model, not the JVM."

---

## 6. Repository setup

### 6.1 New repository

Create a new repository, separate from the old one, so the history stays clean.

```bash
mkdir -p ~/Desktop/probe-web
cd ~/Desktop/probe-web
git init -b main
```

Create a remote on GitHub (private for now) when you are ready to deploy.

### 6.2 AGENTS.md (write this first)

Create `AGENTS.md` at the root. It is read by Cursor and Claude Code as project instructions. Paste the following and adjust if needed:

```markdown
# AGENTS.md

## What this project is
Probe Web: a static web app that teaches the Java Memory Model through eight scenes.
Single user for now. No backend. No accounts.

## Non-negotiable rules
- The model in src/model is the source of truth for every allowed outcome.
- Do not hard-code outcomes in UI code. Read them from the model output.
- Do not add Java execution, a server, a database, or any network call to a non-bundled host.
- Do not add topics beyond the JMM chapter.
- Do not remove or weaken a litmus test. If a test seems wrong, stop and write the reason in the PR description.
- Animations may only render values present in a trace snapshot.
- Every scene must include "What this model covers" and "What it doesn't" notes.
- Keep files under 300 lines. Split by responsibility.
- Use sentence case in all UI text. Button labels are verbs.
- Respect prefers-reduced-motion and keyboard operation on every interactive element.

## Commands
- npm run dev          start the dev server
- npm run typecheck    tsc --noEmit
- npm run lint         eslint
- npm test             vitest (model, content, components)
- npm run test:e2e     playwright
- npm run build        production build, including content validation
- npm run validate     content validation only

## Definition of done
typecheck, lint, test, build, and e2e all pass. axe reports no violations on the changed scene.
```

### 6.3 Directory layout

```
probe-web/
  AGENTS.md
  README.md
  package.json
  tsconfig.json
  vite.config.ts
  vitest.config.ts
  playwright.config.ts
  eslint.config.js
  .prettierrc
  .nvmrc                       pin the Node major version
  .github/workflows/ci.yml
  index.html
  public/
    favicon.svg
    fonts/                     self-hosted woff2 files (no Google Fonts calls)
  content-source/
    archive/                   copies of the old narrative and JSON, for reference only
  src/
    main.tsx
    app/
      App.tsx
      routes.ts
      theme.css                design tokens as CSS variables
      fonts.css
    model/
      types.ts                 Program, Action, Outcome, Trace, Snapshot
      dsl.ts                   expands high-level ops (count++) into actions
      enumerate.ts             candidate executions and outcome sets
      happensBefore.ts         happens-before graph and checks
      trace.ts                 builds display traces and snapshots from witnesses
      rules.ts                 rule names and spec links (JLS 17.4)
      __tests__/
        litmus.test.ts
        enumerate.test.ts
        dsl.test.ts
        trace.test.ts
    scenes/
      index.ts                 ordered list of scenes
      01-lost-update/
        scene.ts               metadata, programs, expected outcomes, Apply spec, Verify prompts
        copy.md                narration for each beat
        story.ts               real-world anchor and source links
      02-visibility/
      03-happens-before/
      04-volatile/
      05-synchronized/
      06-atomics-cas/
      07-safe-publication/
      08-review/
    beats/
      Understand.tsx
      Visualize.tsx
      Experiment.tsx
      Apply.tsx
      Verify.tsx
      BeatBar.tsx
    viz/
      ThreadLanes.tsx          the threads as lanes
      MemoryColumn.tsx         shared memory
      HbArrows.tsx             happens-before arrows
      CacheLanes.tsx           last value each thread observed, with its source write
      Counterexample.tsx       the failing interleaving, step by step
      Playback.tsx             play, pause, step, reset, skip controls
      Stale.tsx                the stale-value emphasis
    apply/
      ProgramEditor.tsx        structured editor for rows and toggles
      JavaPreview.tsx          Java lines that match the editor state
      Checker.tsx              runs the model and renders results
    shell/
      Map.tsx                  chapter map
      SceneRunner.tsx          hosts the five beats
      Settings.tsx
      HelpOverlay.tsx
      Intro.tsx
    progress/
      store.ts                 Zustand store
      persist.ts               localStorage read and write with versioning
      schema.ts                Zod schema for stored progress
      exportImport.ts
    content/
      schema.ts                Zod schema for scene content
      validate.ts              build-time validator
      markdown.ts              loads copy.md at build time
    lib/
      keyboard.ts
      reducedMotion.ts
      ids.ts
  e2e/
    map.spec.ts
    scene-01.spec.ts
    keyboard.spec.ts
    a11y.spec.ts
  scripts/
    validate-content.ts
    check-no-network.ts
```

### 6.4 Dependencies

Install the current stable major of each package at setup time, then pin exact versions in `package.json`.

Runtime:
- `react`, `react-dom`
- `motion` (the animation library formerly called Framer Motion)
- `zustand`
- `zod`
- `shiki` (highlighting runs at build time; keep it out of the client bundle where possible)

Build and test:
- `vite`, `@vitejs/plugin-react`
- `typescript`
- `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`
- `@playwright/test`
- `@axe-core/playwright`
- `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`
- `prettier`

Do not add a CSS framework. Use CSS variables and CSS modules. Do not add a component library. The UI is small and custom.

### 6.5 Configuration rules

- `tsconfig.json`: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`.
- `vite.config.ts`: no external `base` path. Build output to `dist/`.
- Content is loaded with `import.meta.glob` at build time, so no runtime file fetches.
- `public/fonts/` holds self-hosted woff2 files. Do not link to Google Fonts. This keeps the app offline-capable and avoids third-party requests.

---

## 7. The model engine

This is the core of the app. Build it first, test it hardest, and do not build UI on top of it until the litmus tests pass.

### 7.1 Scope of the model

The engine models a teaching subset of the Java Language Specification, chapter 17.4 (Memory Model). It covers:

- Program order within each thread.
- Synchronization order: a total order over monitor actions, volatile accesses, and thread start and join actions, consistent with program order.
- Synchronizes-with edges: an unlock of a monitor synchronizes with each later lock of the same monitor; a volatile write synchronizes with each later volatile read of the same variable; `Thread.start()` synchronizes with the first action of the started thread; the last action of a thread synchronizes with a `join()` that returns.
- Happens-before, defined as the transitive closure of program order and synchronizes-with.
- Plain reads: a read may see any write to the same variable that does not happen-after the read and is not overwritten by another write that happens-between the write and the read.
- Volatile reads: a volatile read sees the last volatile write to the same variable in synchronization order before it.

It does not cover:

- Out-of-thin-air values. The model excludes them by requiring that every read's value be computable from a consistent set of write values. A known litmus case (LB with dependencies) is listed as an expected exclusion.
- The full final-field guarantees for `final` fields. Scene 7 covers the practical consequence only.
- Compiler and JIT transformations. Scene 2 shows these as labeled "what the compiler may do" animations, not as model output.
- Hardware memory models. Cache lanes are a teaching device (section 9.4), not a claim about CPUs.
- Liveness. The model can say a reader may see a stale value. It cannot say a loop never terminates. Scene 2 states this explicitly.

### 7.2 Program representation

A scene's program is written in a small TypeScript DSL and expanded into actions. The DSL is for authoring. The engine only sees actions.

```ts
// src/model/types.ts
export type Access = 'plain' | 'volatile';

export type Operand = number | { reg: string; add?: number };

export type Action =
  | { kind: 'read';  id: string; thread: string; target: string; access: Access; into: string }
  | { kind: 'write'; id: string; thread: string; target: string; access: Access; value: Operand }
  | { kind: 'lock';  id: string; thread: string; monitor: string }
  | { kind: 'unlock'; id: string; thread: string; monitor: string }
  | { kind: 'start'; id: string; thread: string; child: string }
  | { kind: 'join';  id: string; thread: string; child: string; into?: string }
  | { kind: 'print'; id: string; thread: string; reg: string };

export interface Program {
  id: string;
  title: string;
  init: Record<string, number>;     // initial values of shared variables
  threads: string[];                // 'main' plus worker threads
  actions: Action[];                // in program order within each thread
}

export type Outcome = string;       // canonical string of printed values, e.g. "A=1,B=0"

export interface Witness {
  outcome: Outcome;
  rf: Record<string, string>;       // read action id -> write action id (or 'init')
  syncOrder: string[];              // total order of synchronization actions
  values: Record<string, number>;   // computed value of each action
}
```

### 7.3 The DSL

Authors write high-level operations. The DSL expands them:

| Authored | Expands to |
|---|---|
| `inc('count')` on thread T | `read count -> T.r0`, `write count = T.r0 + 1` |
| `publish('x', 1)` | `write x = 1` (plain) |
| `publishVolatile('ready', 1)` | `write ready = 1` (volatile) |
| `sync('m', [...])` | `lock m`, the body, `unlock m` |
| `spawn('w', [...])` | `start w`, then the body belongs to thread `w` |
| `join('w')` | `join w` |

Action ids are generated as `T.<index>` so every action has a stable name the UI can reference.

### 7.4 Enumeration algorithm

Input: a `Program`. Output: a set of `Outcome` values, each with one witness, plus the full list of candidate executions for debugging.

Steps:

1. **Validate.** Check that every thread's actions are listed, every `start` has a matching thread, every `join` follows its matching thread's actions in program order, and the program has at most 12 actions in total (excluding `start`, `join`, and `print`). Reject larger programs with a clear error.

2. **Enumerate synchronization orders.** Take the synchronization actions (lock, unlock, volatile read, volatile write, start, join). Generate every total order over them that respects program order within each thread. Keep the orders in a list.

3. **For each synchronization order,** build the synchronizes-with edges as defined in 7.1, and compute happens-before as the transitive closure. If happens-before has a cycle, discard this order.

4. **For each plain or volatile read,** compute its candidate writes:
   - Plain read R of variable v: candidates are all writes W to v (including the initial value) such that not `hb(R, W)`, and there is no write W2 to v with `hb(W, W2)` and `hb(W2, R)`.
   - Volatile read R of variable v: the only candidate is the last volatile write to v in the synchronization order before R, or the initial value if none exists.

5. **Choose one candidate per read** (cartesian product over reads). For each choice, form `rf`.

6. **Compute values.** Values are assigned in an order that respects program order and `rf`. A value that depends on itself (a read whose value determines a write that determines the read) makes the candidate invalid. This is how out-of-thin-air values are excluded.

7. **Compute the outcome** from `print` actions. Record the outcome and keep the first witness found for it.

8. **Return** the outcome set and one witness per outcome.

Complexity: at most 12 actions keeps the search in the thousands of candidates for the scenes. The enumerator must finish any scene in under 100 ms on a mid-range phone. The build fails if any scene's enumeration exceeds 50,000 candidates.

### 7.5 Pseudocode

```ts
export function enumerateOutcomes(p: Program): EnumerationResult {
  validate(p);
  const syncActions = p.actions.filter(isSync);
  const plainActions = p.actions.filter(a => !isSync(a));
  const outcomes = new Map<Outcome, Witness>();
  let candidates = 0;

  for (const syncOrder of linearExtensions(syncActions, programOrder(p))) {
    const sw = synchronizesWith(p, syncOrder);
    const hb = transitiveClosure(programOrder(p), sw);
    if (hasCycle(hb)) continue;

    const readChoices = plainAndVolatileReads(p).map(r => ({
      read: r,
      options: candidateWrites(p, r, hb, syncOrder),
    }));

    for (const choice of product(readChoices)) {
      candidates++;
      if (candidates > MAX_CANDIDATES) throw new Error('candidate limit exceeded');

      const values = computeValues(p, choice);   // null if self-dependent
      if (!values) continue;

      const outcome = printedOutcome(p, values);
      if (!outcomes.has(outcome)) {
        outcomes.set(outcome, buildWitness(outcome, choice, syncOrder, values));
      }
    }
  }
  return { outcomes, candidates };
}
```

`linearExtensions` must be implemented as a backtracking generator, not by generating all permutations and filtering. For the scenes' sizes this is fast, but it must not be naive.

### 7.6 Rules table (shown in the UI)

Each arrow in the Visualize beat carries a rule name. The rule names and sources are defined in `rules.ts`:

| Rule id | Label shown | Source |
|---|---|---|
| `po` | Program order | JLS 17.4.2 |
| `unlock-lock` | Unlock then lock | JLS 17.4.4 |
| `volatile` | Volatile write then read | JLS 17.4.4 |
| `start` | Thread start | JLS 17.4.4 |
| `join` | Thread join | JLS 17.4.4 |
| `plain-read` | Plain read may see | JLS 17.4.5 |
| `volatile-read` | Volatile read sees last write | JLS 17.4.7 |

Verify each section reference against the current JLS before shipping. Section numbers can change between Java versions. The app states "Java SE 21 specification" and links to the chapter.

### 7.7 Litmus test suite

These tests are the acceptance criteria for the engine. Build them before any UI. Each test lists the expected outcome set. The model must return exactly that set.

**L1. Lost update (plain).** Two threads each run `count++` once. Main joins both and prints `count`.
- Expected outcomes include `count=1` and `count=2`. `count=2` is allowed. `count=1` is allowed. Assert both appear.

**L2. Store buffering, plain.** T1: `x = 1; r1 = y`. T2: `y = 1; r2 = x`. Print r1, r2.
- Expected includes `r1=0,r2=0`.

**L3. Store buffering, volatile.** Same as L2 with all four accesses volatile.
- Expected excludes `r1=0,r2=0`.

**L4. Message passing, plain flag.** T1: `data = 42; flag = 1`. T2: `r1 = flag; r2 = data`. Print r1, r2.
- Expected includes `r1=1,r2=0`.

**L5. Message passing, volatile flag.** Same as L4, `flag` volatile.
- Expected excludes `r1=1,r2=0`. Expected includes `r1=1,r2=42`.

**L6. Monitor handoff.** T1: `sync(m) { x = 1 }`. T2: `sync(m) { r1 = x }`. Print r1.
- Expected excludes a stale read when T2's block runs after T1's. Assert the outcome `r1=0` appears only when T2's block runs first. Use the witness to confirm the ordering.

**L7. Thread start.** Main: `x = 5; start T`. T: `r1 = x`. Print r1.
- Expected excludes `r1=0`.

**L8. Thread join.** Main: `start T; join T; r1 = x`. T: `x = 7`. Print r1.
- Expected excludes `r1=0`.

**L9. Double-checked locking without volatile.** Writer: `obj = new Object(); field = 42` (modeled as `field` write then `ref` write, plain). Reader: `r1 = ref; r2 = field` (plain). Print r1 (non-null marker), r2.
- Expected includes a case where r1 indicates publication and r2 = 0 (the default value).

**L10. Double-checked locking with volatile reference.** Same as L9 with `ref` volatile.
- Expected excludes publication with r2 = 0.

**L11. Load buffering with dependency (exclusion).** T1: `r1 = x; y = r1`. T2: `r2 = y; x = r2`. Print r1, r2.
- Expected excludes `r1=1,r2=1`. This is an out-of-thin-air case. The test documents the known exclusion, and the test name says so.

**L12. Visibility loop (monotonic).** Writer: `flag = 1` (volatile). Reader: `r1 = flag; r2 = flag` (volatile). Print r1, r2.
- Expected excludes `r1=1,r2=0`. This is the monotonic-visibility property Scene 2 uses.

**L13. Atomic counter (`AtomicInteger.incrementAndGet`).** Model `incrementAndGet` as an atomic read-modify-write action with the `cas` semantics. Two threads each increment once.
- Expected contains only `count=2` at the end of join.

**L14. CAS retry.** Two threads each run `compareAndSet(0, 1)` on `x` and print the boolean.
- Expected: exactly one thread returns true in every outcome.

Add `cas` as an action kind for L13 and L14. The `Action` union in 7.2 is extended with `{ kind: 'cas'; ... }`. Document this extension in `types.ts`.

### 7.8 Test rules

- Each litmus test has a name that states its purpose and the JLS section it covers.
- The test asserts both presence and absence. Presence checks guard against a model that is too strict. Absence checks guard against a model that is too loose.
- A litmus test that fails blocks the build.
- A new scene cannot merge until its programs have litmus-style expectations written in `scene.ts`, and those expectations match the enumerator. See section 8.4.

---

## 8. Scenes: content and structure

### 8.1 Scene file structure

Each scene has four files:

- `scene.ts`: metadata, programs (broken, fixed, variants), expected outcomes, Apply spec, Verify prompts. Validated by Zod.
- `copy.md`: narration for each beat, in Markdown with simple headings for each beat.
- `story.ts`: the real-world anchor: title, summary, source links, and what the reader should take away.
- `index.ts` (optional): re-exports.

### 8.2 Scene metadata schema

```ts
// src/content/schema.ts (abridged)
export const SceneSchema = z.object({
  id: z.string().regex(/^[0-9]{2}-[a-z-]+$/),
  order: z.number().int().min(1).max(8),
  title: z.string().min(3).max(60),
  question: z.string().min(10).max(160),      // the question the scene answers
  brokenProgram: z.string(),                   // program id
  fixedProgram: z.string().optional(),
  variants: z.array(z.string()).default([]),
  expected: z.array(z.object({
    program: z.string(),
    mustContain: z.array(z.string()),          // outcome strings
    mustExclude: z.array(z.string()),
  })),
  predictions: z.array(z.object({
    id: z.string(),
    beat: z.enum(['understand', 'verify']),
    prompt: z.string(),
    candidates: z.array(z.object({ outcome: z.string(), correct: z.boolean(), why: z.string() })).min(2).max(4),
  })),
  apply: z.object({
    start: z.string(),                         // program id the reader edits
    allowedEdits: z.array(z.enum(['volatile', 'synchronized', 'atomic', 'reorder'])),
    accept: z.object({ mustExclude: z.array(z.string()), mustContain: z.array(z.string()).default([]) }),
    minimalFixes: z.array(z.object({ id: z.string(), description: z.string(), programs: z.string() })),
    hints: z.array(z.object({ trigger: z.string(), text: z.string() })),
  }),
  verify: z.object({
    breakIt: z.object({
      start: z.string(),
      target: z.string(),                      // outcome the reader must cause
      explanation: z.string(),                 // model explanation shown after submission
    }),
    explorePrompts: z.array(z.string()),
  }),
  modelCovers: z.string(),
  modelDoesNot: z.string(),
});
```

### 8.3 Validation at build time

`scripts/validate-content.ts` runs as part of `npm run build` and fails the build when:

- A `mustContain` outcome is not produced by the model for that program.
- A `mustExclude` outcome is produced.
- A minimal fix does not satisfy `accept` when run through the checker.
- A broken program does not produce its documented failing outcome.
- Narration exceeds the maximum paragraph length (4 sentences).
- A required note (`modelCovers`, `modelDoesNot`) is empty.
- A Verify prediction's correct candidates do not match the model's outcome set.

This is the mechanism that keeps the content honest. A scene that teaches something the model does not produce cannot be published.

### 8.4 Scene authoring checklist

For every new scene:

1. Write the question in one sentence the reader would ask after seeing the failure.
2. Write the broken program in the DSL. Keep it under 8 actions per thread.
3. Run the model. Record every outcome. Check that the failing outcome is present.
4. Write the fixed program. Check that the failing outcome disappears.
5. Write the expected block (mustContain, mustExclude).
6. Write two to four predictions for Understand and Verify. Make at least one prediction tempting: a plausible wrong answer that the model rules out.
7. Write the Apply spec. List every minimal fix that passes, and the hints for the common mistakes.
8. Write the Verify break-it task: the correct program, the bad outcome to cause, and the explanation.
9. Write the narration in `copy.md`. Four beats, short paragraphs.
10. Write `story.ts` with a real source for the anchor. Check every link. Use a link only if you have read the source.
11. Write `modelCovers` and `modelDoesNot`.
12. Run `npm run validate`, then `npm test`, then `npm run test:e2e -- scene-NN`.

### 8.5 The eight scenes

Each scene lists: question, broken program, failure shown, fix, Apply task, Verify task, and the anchor to research.

#### Scene 1: Lost update

- **Question:** Two threads each add 1 to a counter. Why can the total be short?
- **Broken program:** `count++` on a plain field, two threads, each once. Main joins both and prints `count`.
- **Failure shown:** Both threads read 0 and write 1. Final value is 1, not 2.
- **Understand:** The reader guesses the result first, then sees the interleaving play out with lanes and a memory column.
- **Visualize:** The read and write of `count++` are shown as two actions. Program order arrows are drawn. There is no arrow from one thread's write to the other's read. Toggling in a `synchronized` block adds the unlock-lock arrow and removes the bad outcome.
- **Experiment:** The reader steps the threads. Prompt: "Find the run where the final value is 1." Then: "Find a run where it is 2."
- **Apply task:** Start with the broken counter. Allowed edits: `synchronized` on the read-modify-write, `atomic` on the field. Accept: `mustExclude count=1`, `mustContain count=2`. Minimal fixes: AtomicInteger (tightest), synchronized method or block (acceptable). Hint for the common mistake: "Making `count` volatile does not fix this. The read and write are still two separate steps, and another thread can run between them."
- **Verify task:** Predict the outcomes of a three-thread version with `count++` on a plain field. Break-it: start from the correct `AtomicInteger` version and make the smallest change that reintroduces lost updates. Explanation: "Replacing the atomic with a plain read and write brings back the two separate steps."
- **Real-world anchor:** Research a publicly documented lost-update incident in a metrics or counter library, and cite its issue or post. Use a case that is documented, not a story from memory.
- **Model covers:** Plain reads, program order, interleavings, synchronized and atomic updates.
- **Model does not cover:** Cache effects, hardware coherence, JIT rewriting of the loop.
- **Note:** Virtual threads (Java 21) get a callout here. They change how many threads you run, not the memory rules.

#### Scene 2: Visibility

- **Question:** A worker loop never stops after the main thread sets a flag. Why?
- **Broken program:** Worker: `while (!flag) { }`. Main: `flag = true` (plain). Main also prints when done.
- **Failure shown:** In the model, the worker's read may keep returning the initial value forever. The model can show "may return stale" for each read. It cannot show "never terminates."
- **Understand:** Two-panel story. Left: the source code. Right: a labeled animation titled "What the compiler may do," showing the loop read hoisted out of the loop. This animation is explicitly marked as a JIT story, not a model output.
- **Visualize:** Plain read sees the initial value in the candidate set. Changing `flag` to volatile removes the stale value from the set of possible reads.
- **Experiment:** The reader runs the model reads step by step. Prompt: "Can the worker read `true` and then `false`?" Answer: plain, yes; volatile, no (L12).
- **Apply task:** Make the flag visible to the worker. Allowed edits: `volatile`, `synchronized` read and write. Accept: monotonicity holds (`r1=1,r2=0` excluded). Minimal fix: volatile flag. Hint: "A volatile keeps the flag's order consistent for every read. It does not make the loop faster, and it does not promise the loop stops in a time bound."
- **Verify task:** Predict whether a version with a non-volatile flag and a `Thread.sleep` in the loop is correct. Explanation: sleep changes timing, not the rule. Break-it: write the worker so a correct program can show a reversed flag.
- **Real-world anchor:** Research a documented JIT-related "loop never exits" bug report from the OpenJDK or a well-known engineering blog, and cite it. Check the anchor with a source before publishing.
- **Model covers:** Plain versus volatile reads of one variable, monotonicity.
- **Model does not cover:** Liveness (whether the loop ever ends), JIT hoisting itself.

#### Scene 3: Happens-before

- **Question:** Why does "I added a sleep and it works" not count as a fix?
- **Broken program:** Main writes `x = 5`, then starts a worker. The worker reads `x`. Sleep is added to the main thread between the two actions in a second version.
- **Failure shown:** The sleep version passes in testing and the model still says the read may see 0 in some schedules. The model shows which edges are missing.
- **Understand:** The reader sees two runs, one without sleep and one with sleep, and both produce a stale read in the model. Only the first one is marked as wrong, because the second's stale read is labeled "not forbidden, only less likely in practice." This distinction is the point: the model says what is allowed, not what is likely.
- **Visualize:** The full happens-before graph. Edges are labeled: program order, thread start. Remove the start edge and the stale read appears. Add a volatile write and read pair, then show the edge that makes the read safe.
- **Experiment:** Build a graph. Prompt: "Add the minimum edge so the read sees 5."
- **Apply task:** A program with three threads and two shared variables. Allowed edits: volatile, synchronized, reorder within a thread's program order is not allowed (only the access mode can change). Accept: the named read sees the named write in every interleaving. Minimal fix: volatile on the handoff variable.
- **Verify task:** Predict which of four snippets are safe. Break-it: remove the single edge that makes a correct handoff work.
- **Real-world anchor:** A documented public incident or post-mortem where a sleep or delay masked a race. Research and cite.
- **Model covers:** Program order, thread start and join, volatile and monitor edges.
- **Model does not cover:** Timing, scheduler fairness.

#### Scene 4: volatile

- **Question:** A field is volatile. Why does `count++` still lose updates?
- **Broken program:** `count` volatile, two threads each run `count++`.
- **Failure shown:** The final count can be 1. Volatile gives ordering and visibility, not atomicity of the read-modify-write.
- **Understand:** The reader sees the volatile flag fix work for a flag and fail for a counter, side by side.
- **Visualize:** Volatile write-read edges drawn. The read and write inside `count++` are still two actions, and no edge makes the pair atomic.
- **Experiment:** Step the two `count++` threads. Prompt: "Make the final count 1 while the field is volatile."
- **Apply task:** Classify three fields: a flag, a counter, a published reference. Allowed edits per field. Accept: the flag is volatile, the counter uses an atomic, the reference is volatile (safe publication).
- **Verify task:** Predict outcomes of a volatile flag guarding data. Break-it: change the flag to plain and find the smallest counterexample.
- **Real-world anchor:** A documented case where a team marked a counter volatile and saw lost updates. Research and cite.
- **Model covers:** Volatile semantics for reads and writes, the difference between volatile and atomic read-modify-write.
- **Model does not cover:** Hardware fences, cache lines.

#### Scene 5: synchronized

- **Question:** A reader sees a balance updated but not the matching history entry. Why?
- **Broken program:** Writer updates `balance` and `history` in two writes. Reader reads both. Both plain.
- **Failure shown:** Reader sees the new balance and the old history.
- **Understand:** Two fields move together, and one reader sees them out of step.
- **Visualize:** A synchronized block around both writes. The unlock-lock edge makes the reader see both or neither.
- **Experiment:** Step through with and without the lock. Prompt: "Find a schedule where the reader sees half an update, then find the same schedule with the lock."
- **Apply task:** Guard a pair of fields. Allowed edits: synchronized, volatile. Accept: the reader never sees new balance with old history. Minimal fix: synchronized block on both reads and both writes.
- **Verify task:** Predict whether making only the writer synchronized is enough. Answer: no, the reader must lock too (the monitor orders both sides). Break-it: remove the reader's lock.
- **Real-world anchor:** A documented account or cache consistency bug. Research and cite.
- **Model covers:** Monitor semantics, mutual exclusion as ordering.
- **Model does not cover:** Lock contention, deadlock, fairness.

#### Scene 6: Atomics and CAS

- **Question:** Two threads each check-then-set a flag. Why do both sometimes win?
- **Broken program:** `if (x == 0) x = 1` on a plain field, two threads. Each prints whether it set the value.
- **Failure shown:** Both threads see 0 and both set to 1. Both report success.
- **Understand:** The reader sees both threads pass the check before either writes.
- **Visualize:** A CAS action as a single block. The check and the set become one action that either succeeds or fails.
- **Experiment:** Step the two threads with the check-then-set, then with CAS. Prompt: "Find the interleaving where both succeed."
- **Apply task:** Replace the check-then-set with `compareAndSet(0, 1)`. Accept: exactly one thread reports true in every outcome (L14). Minimal fix: CAS.
- **Verify task:** Predict whether a retry loop with CAS can livelock. Explanation: the model covers correctness of each attempt, not progress. Break-it: change `compareAndSet` to a plain write.
- **Real-world anchor:** A documented lock-free data structure bug or a well-known retry-loop incident. Research and cite.
- **Model covers:** CAS as an atomic read-modify-write, result correctness.
- **Model does not cover:** Progress (livelock, starvation), ABA problems in detail.

#### Scene 7: Safe publication

- **Question:** A lazily created object is seen half-constructed by another thread. How?
- **Broken program:** Double-checked locking without volatile on the reference. Writer constructs the object and assigns the reference. Reader checks non-null and reads a field.
- **Failure shown:** Reader sees a non-null reference with the default value in the field.
- **Understand:** The reader sees a correct-looking singleton that is wrong only under specific timing. Narration covers the 2001 "Double-Checked Locking is Broken" declaration by Bacon and colleagues, after you verify the citation.
- **Visualize:** Publication edge drawn from the writer's reference write to the reader's reference read only when the reference is volatile.
- **Experiment:** Find the schedule where the reader sees non-null and 0.
- **Apply task:** Make a lazy singleton safe. Allowed edits: volatile on the reference, synchronized. Accept: the non-null reader never sees the default field value (L10). Minimal fix: volatile reference. Hint: "Making the field volatile is not required when the reference is volatile and the field is set before the reference." Verify this claim in the model before keeping the hint.
- **Verify task:** Predict whether a `final` field is safe to read without locking. Explanation: final fields have their own guarantee, which the model covers only in the simple form. Break-it: remove volatile from the reference.
- **Real-world anchor:** The double-checked locking declaration, plus a second source if you find one.
- **Model covers:** Publication via volatile, plain publication failure.
- **Model does not cover:** Full final-field semantics, out-of-thin-air.

#### Scene 8: Putting it together (review)

- **Question:** A service passes code review and still has a race. Can you find it?
- **Program:** A small service with two worker threads, a cache, a flag, and a stats counter. Written as a DSL program with 10 to 12 actions.
- **Failure shown:** The model reports at least two outcomes the code's intent forbids. The reader is not told which ones.
- **Understand:** The reader reads the code and predicts which outcomes are possible. Shown as a checklist of predictions, not a quiz.
- **Visualize:** The full happens-before graph for the service. The reader adds edges to explain the intended behavior.
- **Experiment:** Step through the failing run. Prompt: "Find the run that breaks the cache invariant."
- **Apply task:** Review and fix the service. Allowed edits: all four. Accept: all listed invariants hold. Minimal fixes listed per invariant. Bonus: the checker reports an over-locked fix (for example, locking the whole service when a single field needs volatile) and explains the tighter fix.
- **Verify task:** Write a one-paragraph review comment for a pull request that describes the race. Scored by the reader's comparison with the model's reference comment, shown after submission. This is honest self-assessment, not automatic grading.
- **Real-world anchor:** Your real incident if you provide one (O2). Otherwise a documented public postmortem.
- **Model covers:** All rules in the chapter.
- **Model does not cover:** Anything listed in section 7.1.

---

## 9. Beat specifications

Each beat is a React component that receives the scene and a shared playback state. Beats are shown in order by default, but the reader can jump to any beat through the beat bar (section 9.6).

### 9.1 Understand

- **Inputs:** `scene.predictions` where `beat === 'understand'`, the broken program's witness for the failing outcome, and `copy.md` section "Understand".
- **Flow:**
  1. Show the program and the question.
  2. Show the prediction card. The reader selects a candidate outcome. The selection is saved, not graded yet.
  3. Play the failing trace. The reader can play, pause, step, and skip.
  4. When the stale outcome appears, trigger the Stale emphasis.
  5. Show the explanation (copy section). Reveal the prediction's correct or incorrect status with its `why` text.
- **Output saved:** The prediction and its correctness.

### 9.2 Visualize

- **Inputs:** The program's happens-before graph, the rule list, and the outcome set.
- **Flow:**
  1. Show the threads as lanes and the actions as blocks.
  2. Draw program-order arrows.
  3. Add a rule toggle panel. Each toggle corresponds to a rule id from section 7.6. Toggling a rule adds or removes the arrows for that rule and re-runs the outcome set from the model.
  4. Show the outcome set as a list that shrinks or grows as rules are toggled. Each outcome shows its status: allowed or forbidden under the current rules.
- **Rule toggles must use the model.** The app must never draw an arrow the model does not use.

### 9.3 Experiment

- **Inputs:** The full trace list for the program (all witnesses plus interleavings), a step scheduler.
- **Flow:**
  1. The reader sees the program with two thread lanes and a Step A / Step B / Auto control.
  2. Before the run starts, the reader predicts the outcome (a prompt from `scene.predictions` or an exploration prompt).
  3. The reader steps. Each step updates the snapshot.
  4. At the end, the actual outcome is shown. If it differs from the prediction, the card says so and shows the interleaving.
  5. The reader can run the Find prompts: "Find the run where ..." The scheduler checks whether the reader's current run matches a witness for the target outcome and reports it.
  6. Reset is instant. It reverts snapshot index to 0 without animation.
- **Scheduler rule:** The scheduler may only step actions that are enabled in the model. A thread waiting on a lock cannot be stepped until the lock is free.

### 9.4 Apply

- **Inputs:** `scene.apply`, the start program, the checker.
- **Flow:**
  1. The reader sees the program as rows. Each row is one action. Each row has toggles for allowed edits.
  2. Changing a toggle updates the Java preview on the right, showing the equivalent Java lines.
  3. The reader clicks "Check my fix." The checker runs the model on the edited program.
  4. The result panel shows one of:
     - **Passed.** The accept conditions hold. The panel names the fix the reader chose and whether it is minimal.
     - **Passed, over-locked.** The panel names the tighter fix and why it is sufficient.
     - **Failed.** The panel shows the first counterexample as a step-by-step trace, with the specific reason: "Thread B reads 1 because nothing orders A's write before B's read."
  5. Hints are shown after two failed checks, not before.
- **Checker output** is structured data, so the UI renders it and tests can assert it.

### 9.5 Verify

- **Inputs:** `scene.predictions` where `beat === 'verify'`, `scene.verify.breakIt`, `scene.verify.explorePrompts`.
- **Flow:**
  1. Show a snippet and a prediction prompt. The reader picks every outcome they think is possible (a multi-select over the candidate list).
  2. Submit. The model's full outcome set is shown. Each candidate gets a status and its `why`.
  3. Break it: the reader is given a correct program and asked to cause a target outcome with the smallest change. The checker verifies the change produces the target outcome.
  4. After a successful break, the reader writes one or two sentences explaining why. The model's explanation is shown after submission. The reader marks whether their explanation matched. This is self-assessment.
  5. Mastery indicator: a scene is marked "mastered" when the reader has passed the break-it task and self-assessed the explanation as matching.
- **Note:** No grade, no score, no percentage.

### 9.6 Beat bar and navigation

- Five beat labels in a row: Understand, Visualize, Experiment, Apply, Verify. Use plain text, sentence case.
- The current beat is marked with a bottom rule in `ink`. Completed beats get a small filled circle. Beats are never numbered.
- Beats are not locked, but Apply and Verify show a note when the reader has not run Experiment: "You can start here. Experiment shows the failure in detail if you want it first."

---

## 10. Archive and delete the old project

This section removes the SwiftUI app and the Spring Boot backend. Work through the steps in order. Nothing is deleted until the backup is verified.

### 10.1 Before you start

- Close Xcode.
- Confirm you are in `~/Desktop/ProgrammingApp`.
- Keep this document open in a second window.

### 10.2 Check the current state

```bash
cd ~/Desktop/ProgrammingApp
git status
git branch --show-current
git log --oneline -5
```

Expected branch: `cursor/cursor-design-theme-e6c4`.

If `git status` shows uncommitted changes, commit them on the current branch before continuing:

```bash
git add -A
git commit -m "archive: final SwiftUI state before web redesign"
```

### 10.3 Create the safety backups

Create a full mirror clone (includes all branches and history):

```bash
git clone --mirror ~/Desktop/ProgrammingApp ~/Desktop/ProgrammingApp.mirror.git
```

Create a zip (includes uncommitted files and the `.git` folder):

```bash
cd ~/Desktop
zip -r ProgrammingApp-backup-2026-12-13.zip ProgrammingApp \
  -x "*/DerivedData/*" "*/.build/*" "*/node_modules/*"
```

Verify the zip contains the files you expect:

```bash
unzip -l ~/Desktop/ProgrammingApp-backup-2026-12-13.zip | tail -n 3
unzip -l ~/Desktop/ProgrammingApp-backup-2026-12-13.zip | grep -c "\.swift$"
unzip -l ~/Desktop/ProgrammingApp-backup-2026-12-13.zip | grep -c "\.java$"
```

The `.swift` and `.java` counts must be greater than zero. Do not continue until they are.

### 10.4 Tag the archive point

```bash
cd ~/Desktop/ProgrammingApp
git tag -a archive/swiftui-and-spring-final -m "Final state before the web redesign"
git tag --list "archive/*"
```

### 10.5 Create the deletion branch

Deleting on a new branch keeps the old code reachable through the tag. Nothing is lost.

```bash
git checkout -b redesign/web-start
```

### 10.6 Find what to delete

Run these searches. Compare the output with the table in section 10.7 before deleting anything.

```bash
# Xcode and iOS
find . -maxdepth 4 -name "*.xcodeproj" -o -maxdepth 4 -name "*.xcworkspace"
find . -maxdepth 4 -name "*.swift" | head -n 50
find . -maxdepth 4 -name "Package.swift"

# Java backend and database
find . -name "pom.xml" -not -path "*/node_modules/*"
find . -path "*/db/migration/*" -name "*.sql"
find . -iname "*flyway*" -o -iname "*pgvector*"
find . -iname "docker-compose*" -o -name "Dockerfile*"
find . -name "*.java" | head -n 50

# Content and scripts
find . -name "*.sqlite" -o -name "probe-content.sqlite"
find content -type f 2>/dev/null
find scripts -type f 2>/dev/null
```

### 10.7 Deletion table

Decide each item. Copy anything marked "Copy first" into `content-source/archive/` in the new repository before deleting it.

| Item (likely location) | Action | Reason |
|---|---|---|
| Xcode project (`*.xcodeproj`, `*.xcworkspace`) | Delete on branch | iOS app archived |
| All Swift source for the app (`Probe/`, `Engine/`, `Views/`, `Models/`) | Delete on branch | Replaced by web |
| `Package.swift` and Swift package folders | Delete on branch | Not needed |
| `ProbeTheme` and DESIGN.md tokens | Copy first | Reuse ideas only; the new palette is in section 3 |
| SwiftData models and persistence code | Delete on branch | Progress moves to localStorage |
| Practice tab, path units, MCQ views | Delete on branch | Removed by decision D5 |
| `RaceSimEngine` (Swift) | Copy first, then delete | Behavior is reimplemented in TypeScript; keep the file for reference |
| `RootTabView`, Labs and Design tabs | Delete on branch | Single chapter web app |
| `backend/` or Spring Boot module (`pom.xml`, `src/main/java`) | Delete on branch | No backend (D4) |
| Flyway migrations (`db/migration/`) | Delete on branch | No Postgres |
| pgvector configuration and any embedding code | Delete on branch | Not used |
| `docker-compose*`, `Dockerfile*` | Delete on branch | No server |
| `probe-content.sqlite` | Delete on branch | Content moves to TypeScript scenes |
| `content/learning-center/` (all JSON except concurrency) | Already deleted; confirm | Other 11 topics are gone |
| `content/learning-center/java/concurrency-jmm.json` | Copy first | Source for scene copy and story notes |
| Markdown draft of the concurrency narrative in the Library | Copy first | Source for `copy.md` |
| `scripts/test_content_invariants.py` | Copy first, then delete | Replaced by Zod validation and model tests |
| Other scripts under `scripts/` | Delete on branch | Not needed |
| Sim smoke scripts | Delete on branch | Replaced by Playwright |
| `.cursor/` rules that refer to Swift or Spring | Delete or rewrite | Rewritten in `AGENTS.md` |
| Cursor DESIGN.md (if present) | Copy first | Reference only |
| Any `.env` files with server keys | Delete on branch and rotate the keys | Secrets must not persist |

### 10.8 Copy the reference material

Create the archive folder in the new repository first (section 11.1), then copy:

```bash
mkdir -p ~/Desktop/probe-web/content-source/archive
cp ~/Desktop/ProgrammingApp/content/learning-center/java/concurrency-jmm.json \
   ~/Desktop/probe-web/content-source/archive/
# Copy the Markdown draft from the Library (find its path first with find . -name "*.md")
cp <path-to-markdown-draft> ~/Desktop/probe-web/content-source/archive/
cp ~/Desktop/ProgrammingApp/scripts/test_content_invariants.py \
   ~/Desktop/probe-web/content-source/archive/ 2>/dev/null
```

### 10.9 Delete on the branch

Only run these after the table in 10.7 is confirmed. Use the actual paths from 10.6.

```bash
cd ~/Desktop/ProgrammingApp
git rm -r --quiet <xcodeproj-path> <swift-source-folders> <backend-folder> \
  <db-migration-folder> <docker-files> <scripts-to-delete> <practice-and-mcq-folders>
git status
git commit -m "redesign: remove SwiftUI app and Spring backend (archived at tag archive/swiftui-and-spring-final)"
```

Do not use `rm -rf` on this repository. `git rm` keeps everything in history and is reversible.

### 10.10 Verify the deletion

```bash
cd ~/Desktop/ProgrammingApp
git ls-files | grep -E "\.swift$|\.java$|pom\.xml|xcodeproj|\.sqlite$" | head
git grep -il "spring\|postgres\|swiftdata\|swiftui" | head
```

Both commands should return nothing, or only the archive material you intentionally kept. If either returns surprising files, stop and check them.

### 10.11 Retire the old repository from daily use

- Keep the `ProgrammingApp` folder, but do not build from it.
- Keep the mirror clone and the zip for at least one month.
- Once the web app passes Phase 3 (section 15), you may delete the old folder from your Desktop. Keep the mirror.

---

## 11. Building the new repository

### 11.1 Create the skeleton

```bash
cd ~/Desktop/probe-web
mkdir -p src/{app,model/__tests__,scenes,beats,viz,apply,shell,progress,content,lib}
mkdir -p e2e scripts public/fonts content-source/archive .github/workflows
touch AGENTS.md README.md
```

Then write `AGENTS.md` (section 6.2), `package.json`, and the configuration files.

### 11.2 Node setup

- Install the Node version in `.nvmrc`. Use the current LTS major.
- Install dependencies with `npm ci` after the first `npm install`.
- Commit `package-lock.json`.

### 11.3 package.json scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "npm run validate && tsc --noEmit && vite build && npm run check:network",
    "validate": "tsx scripts/validate-content.ts",
    "check:network": "tsx scripts/check-no-network.ts",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "preview": "vite preview"
  }
}
```

### 11.4 check-no-network.ts

This script fails the build when the built output or source contains any of the following: `fetch(`, `XMLHttpRequest`, or a URL whose host is not in the allowlist (`localhost`, and the production domain). The allowlist is one line in the script. Start with an empty list and add to it only with a written reason in the PR.

### 11.5 Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm test`
5. `npm run build`
6. Install Playwright browsers, then `npm run test:e2e` on Chromium, WebKit, and a mobile emulation profile.
7. Upload the Playwright report as an artifact on failure.

---

## 12. UI, state, and progress

### 12.1 Screens

Only four screens exist in v1:

1. **Intro.** Shown once, on first visit. Three short paragraphs and a "Start with scene 1" button. Can be revisited from the help menu.
2. **Map.** The chapter path. Eight nodes in a vertical sequence (desktop: a single column; phone: the same column). Each node has the scene title and the one-sentence statement of what the reader can do after it. The next unlocked scene is the highlighted node. Completed scenes are marked with a filled rule. Locked scenes are visible but greyed, with the unlock condition in text.
3. **Scene runner.** The five beats, the stage, the narration, and the playback controls (section 3.5).
4. **Settings.** Motion (system, reduced, full), theme (system, light, dark), export progress, import progress, reset progress (with a confirmation that names the consequence).

### 12.2 Unlock rules

- Scene 1 is always unlocked.
- Scene N unlocks when scene N-1 has its Apply task passed.
- The reader can always open the Experiment beat of a locked scene, read-only, as a preview. This keeps the app open-ended without making progress feel punitive.

### 12.3 Progress data

Stored under a versioned key in `localStorage`:

```ts
// key: probe:v1
interface StoredProgress {
  schema: 1;
  updatedAt: string;                     // ISO 8601
  scenes: Record<SceneId, {
    beats: Record<'understand' | 'visualize' | 'experiment' | 'apply' | 'verify', 'seen' | 'done' | null>;
    predictions: { id: string; choice: string[]; correct: boolean; at: string }[];
    applyPassed: boolean;
    applyAttempts: number;
    breakItPassed: boolean;
    selfAssessment: 'matched' | 'partly' | 'missed' | null;
    completedAt: string | null;
  }>;
  settings: {
    motion: 'system' | 'reduced' | 'full';
    theme: 'system' | 'light' | 'dark';
  };
}
```

Rules:

- Writes go through one function. Reads validate with Zod. An invalid stored value is moved to `probe:v1:backup` and the app starts clean, with a visible notice.
- Export produces a JSON file with the same shape. Import validates the file with the same Zod schema before merging.
- Storage is not required. If `localStorage` is unavailable (private mode, blocked), the app works without saving and shows one line in Settings that progress will not persist.
- No data leaves the device.

### 12.4 Store

Zustand holds the in-session state only: current scene, current beat, playback position, selected rule toggles, and the current Apply draft. Persisted progress is written through `persist.ts` on each completed step.

### 12.5 Keyboard

| Key | Action |
|---|---|
| Space | Play or pause the stage |
| Right arrow | Step forward one action |
| Left arrow | Step back one action |
| Shift + Right / Left | Next or previous beat |
| R | Reset the stage to step 0 |
| S | Skip the current animation to its final snapshot |
| Enter | Activate the focused control |
| Escape | Close an overlay |
| ? | Open the help overlay listing these keys |
| 1 to 8 (on the map) | Open scene N if it is unlocked |

Focus is always visible (a 3px outline in `ink`, with an offset of 2px). The focus order matches the visual order. Skip-to-content is the first focusable element.

### 12.6 Screen reader support

- The narration region is an `aria-live="polite"` region. It announces the new paragraph when the beat changes, not on every playback step.
- The stage has a text description generated from the current snapshot: "Thread A has read 0 from count. Thread B is waiting to run. Memory count is 0."
- Each diagram has a `role="img"` with an `aria-label` describing the scene, plus a text alternative available in a collapsible panel for the full trace.
- Stale values are announced with the phrase "stale read" in the description.

### 12.7 Mobile

- Below 720px, lanes become tabs (Thread A, Thread B, Memory). Only one lane is visible at a time, and the memory tab is always reachable.
- Touch targets are at least 44px.
- The beat bar sticks to the top. The playback controls stick to the bottom.
- Test at 360px width, the minimum width in the e2e suite.

---

## 13. Testing strategy

### 13.1 Layers

| Layer | Tool | What it covers | Blocks merge |
|---|---|---|---|
| Model unit tests | Vitest | DSL expansion, enumeration, happens-before, witnesses | Yes |
| Litmus tests | Vitest | L1 to L14 (section 7.7) | Yes |
| Content validation | `tsx scripts/validate-content.ts` | Expected outcomes, minimal fixes, note fields | Yes |
| Component tests | Vitest + Testing Library | Beat components, controls, prediction flow | Yes |
| End-to-end | Playwright | Map, scene 1 full path, keyboard-only path | Yes |
| Accessibility | axe-core via Playwright | Every screen and scene | Yes (no violations allowed) |
| Visual regression | Playwright screenshots (optional) | Layout at 360px, 768px, 1280px | Optional in v1 |
| Performance | Lighthouse CI (optional) | First contentful paint, bundle size | Warning only in v1 |

### 13.2 Model tests in detail

- `dsl.test.ts`: each DSL operation expands to the documented actions, with stable ids.
- `enumerate.test.ts`: a program with a single thread returns exactly one outcome. A two-thread program with no shared state returns exactly one outcome. The candidate limit throws.
- `happensBefore.test.ts`: transitive closure is correct; cycles are detected.
- `trace.test.ts`: every snapshot is consistent with the witness (a read's displayed value equals its rf write's value; the lane status matches the step).

### 13.3 End-to-end scenarios (minimum set)

1. Open the app, see the map, click scene 1, complete the Understand beat with a prediction, and return to the map.
2. In scene 1 Experiment, step to the lost update and confirm the stale emphasis appears.
3. In scene 1 Apply, submit the broken counter and see a counterexample. Submit the `AtomicInteger` fix and see "Passed."
4. Complete the entire scene 1 with keyboard only. Record that the path works without a mouse.
5. With `prefers-reduced-motion` emulated, confirm no movement animation runs and the playback does not start by itself.
6. At 360px width, complete the Visualize beat with the lanes as tabs.
7. Export progress, reset, import progress, and confirm the progress is restored.

### 13.4 Accessibility checks

- axe-core must report zero violations on the map, the scene runner (each beat), and the settings screen.
- Manual checks, once per scene: screen reader pass with VoiceOver on iOS Safari and NVDA on Windows if available, keyboard-only pass, zoom to 200%.

---

## 14. Skills and study material

### 14.1 Skills available in this environment

These are the skills I can use directly when we work on the project together. Use them when the task matches.

| Skill | Use it for | When in the plan |
|---|---|---|
| `frontend-design` | The design plan, color and type tokens, layout review, motion review, and critique of each scene's visual result. Read it before any UI phase. | Phases 2, 3, 5 |
| `skill-creator` | After scene 2 is done, turn the scene authoring checklist (section 8.4) into a reusable project skill, so every later scene follows the same recipe. | After Phase 3 |
| `pdf` | Optional: export a one-page printable JMM cheat sheet from the rules table in section 7.6. | Phase 5, optional |

Skills I checked and do not need for this project: `docx`, `pptx`, `xlsx`, `pdf-reading`, `file-reading`, `docs`, `morning`, `import-memory`. They serve documents, spreadsheets, and slides, which are outside this app.

### 14.2 Engineering skills to learn (the tools in section 6.4)

| Area | What to learn | Why it matters here | Where to start |
|---|---|---|---|
| TypeScript, strict mode | Discriminated unions, exhaustive `switch`, `satisfies`, `as const` | Actions and outcomes are unions; exhaustiveness keeps the model honest | Official TypeScript handbook |
| React 19 | Hooks, state lifting, `useSyncExternalStore`, keys | Beats and the stage are components driven by snapshots | react.dev learn section |
| Vite | Config, `import.meta.glob`, build-time asset handling | Scenes are loaded at build time; no runtime fetches | Vite guide |
| Zod | Schemas, `safeParse`, `z.infer`, refinements | Content validation and progress import | Zod docs |
| Vitest and Testing Library | Unit tests, `userEvent`, accessible queries | Model tests and component tests | Vitest and Testing Library docs |
| Playwright | Locators by role, keyboard actions, emulated devices, reduced motion | The end-to-end and accessibility suites | Playwright docs |
| axe-core | Reading violation reports, `@axe-core/playwright` | Automated accessibility checks | Deque axe docs |
| Motion | `animate`, `layout`, `useReducedMotion` | Motion only between snapshots | Motion docs |
| Zustand | Slices, selectors, persistence middleware (used carefully) | Minimal UI state | Zustand readme |
| GitHub Actions | Workflow files, caching, artifacts | Continuous integration | GitHub Actions docs |
| Cloudflare Pages | Connecting a repo, preview deployments, build settings | Hosting and preview links | Cloudflare Pages docs |
| SVG | `viewBox`, `marker-end` for arrowheads, `aria` attributes on SVG | Happens-before arrows and lanes | MDN SVG docs |

### 14.3 Domain study (the subject itself)

Read or watch these in roughly this order. Each source is real, and you should check current editions before relying on a specific section number.

1. **Java Language Specification, chapter 17 (Threads and Locks), section 17.4 (Memory Model).** The normative source. Read 17.4.1 to 17.4.5 carefully and skim the rest. Every rule in the model comes from here.
2. **Brian Goetz et al., *Java Concurrency in Practice* (Addison-Wesley, 2006).** The practical companion. Read chapters 2 to 4 (thread safety, sharing, composing objects) and chapter 16 (the Java Memory Model).
3. **Doug Lea, "The JSR-133 Cookbook for Compiler Writers."** A compact reference on how the memory model's rules map to reorderings and barriers. Read it once; come back to the table of reorderings.
4. **Aleksey Shipilev, JMM Pragmatics talks and blog posts (from the JVM Anthology).** Shows how the rules behave in real JIT-compiled code. Use it as the source for scene 2's "what the compiler may do" animation, with attribution.
5. **OpenJDK jcstress project.** A stress-test harness for concurrency behavior. Browse its sample tests for litmus test ideas. You are not running it in this app; you are learning the shape of the tests.
6. **Maurice Herlihy and Nir Shavit, *The Art of Multiprocessor Programming*.** Background on atomics, CAS, and lock-free structures for scene 6.
7. **David Bacon et al., "The 'Double-Checked Locking is Broken' Declaration" (2001).** For scene 7. Read it, then cite it accurately.

Note on citations: verify every citation, page number, and URL before it goes into `story.ts`. The app must not contain a source you have not read.

### 14.4 Skills for the cursor or AI workflow

- Write a precise `AGENTS.md` (section 6.2) before asking an agent to write code.
- Work in small PRs: one phase task per branch.
- Ask an agent to explain the model's output before it changes a UI. If the explanation does not match the litmus tests, stop.
- Review every change to `src/model` by hand. This is the one place where a subtle error would teach you the wrong thing.

---

## 15. Phase plan

Each phase has tasks, an exit criterion, and an estimated size for one person working part time.

### Phase 0: Archive and delete (1 day)

Tasks:
- [ ] Run section 10 in full.
- [ ] Create `~/Desktop/probe-web` and the skeleton (section 11.1).
- [ ] Write `AGENTS.md`, `README.md`, and configuration files.
- [ ] Copy reference material into `content-source/archive/` (section 10.8).
- [ ] Set up Node, install dependencies, and confirm `npm run build` runs on an empty `App.tsx`.

Exit criterion: the old repo has the tag and the branch with deletions; the zip and mirror exist and were verified; the new repo builds.

### Phase 1: Model (1 to 2 weeks)

Tasks:
- [ ] Write `types.ts` and `dsl.ts` with tests.
- [ ] Implement `happensBefore.ts` with cycle detection and tests.
- [ ] Implement `enumerate.ts` (section 7.4) with the candidate limit.
- [ ] Implement `trace.ts` to build snapshots from witnesses.
- [ ] Write litmus tests L1 to L14 and make them pass.
- [ ] Write the content validator skeleton (`validate-content.ts`).

Exit criterion: all litmus tests pass; scene 1's enumeration completes in under 100 ms in the test environment; the candidate limit is enforced; no UI code exists yet.

Risk: the enumeration algorithm may not match the JMM on an edge case. If a litmus test disagrees with your expectation, check the JLS text before changing either side. Record the decision in `rules.ts`.

### Phase 2: Shell (1 to 2 weeks)

Tasks:
- [ ] Build `App.tsx`, routes, theme tokens (section 3.3), self-hosted fonts (section 3.4).
- [ ] Build Map, Intro, Settings, HelpOverlay.
- [ ] Build SceneRunner with the beat bar and an empty scene.
- [ ] Build `persist.ts`, `schema.ts`, and export and import.
- [ ] Implement keyboard handling (section 12.5) and reduced motion (section 3.6).
- [ ] Add the Playwright smoke test for the map and an empty scene.
- [ ] Ask `frontend-design` to review the shell against section 3 before you move on.

Exit criterion: an empty scene can be opened, its beats switched, reset, and marked complete with the keyboard alone; progress survives a reload; export and import round-trip; axe reports zero violations on the shell.

### Phase 3: Pilot scenes 1 and 2 (2 weeks)

Tasks:
- [ ] Write scene 1 `scene.ts`, `copy.md`, and `story.ts` (section 8.4).
- [ ] Build the five beats for scene 1 (section 9).
- [ ] Build the Stage, the lanes, the memory column, the arrows, the playback, and the Stale emphasis.
- [ ] Build the Apply editor and the checker output.
- [ ] Build the Verify prediction flow and the break-it task.
- [ ] Repeat for scene 2 (its JIT animation is labeled and separate).
- [ ] Write the e2e suite for scene 1 (section 13.3).
- [ ] Use the skill-creator skill to turn the scene recipe into a project skill.

Exit criterion: you complete scenes 1 and 2 on a phone and a laptop without help; you report what felt wrong; the design is revised from that feedback before Phase 4 starts. This is the review gate you asked for.

### Phase 4: Scenes 3 to 8 (about 4 to 6 weeks)

Tasks: one scene at a time, each following section 8.4. Order: 3, 4, 5, 6, 7, 8. Scene 8 waits for your incident or a sourced public case (O2).

Exit criterion per scene: the scene's content validation passes; its e2e path passes; axe reports zero violations; you complete it once yourself.

### Phase 5: Polish and share preparation (1 to 2 weeks)

Tasks:
- [ ] Full accessibility audit (section 13.4).
- [ ] Mobile pass at 360px, 390px, and 768px.
- [ ] Performance check: bundle size under 250 KB gzipped for the app shell, scenes lazy-loaded.
- [ ] Optional: the printable cheat sheet (`pdf` skill).
- [ ] Deploy to the production domain and check the preview links.
- [ ] Write the README with the rules and the model's limits.

Exit criterion: the app runs offline after first load; all CI checks pass; you decide whether to share it.

---

## 16. Risks and how to handle them

| Risk | Signal | Response |
|---|---|---|
| The model disagrees with the JMM on an edge case | A litmus test you believe in fails | Re-read JLS 17.4. Fix the model or record a documented exclusion in `rules.ts`. Never silence the test. |
| The animation becomes the product | Scenes look good but the model is thin | Apply rule 3 in section 4. Cut any motion that does not show state. |
| Content is too heavy to finish | Scene 1 takes more than two weeks | Shorten the narration, not the Apply task. Keep the broken program. |
| Scope creep toward a course catalog | Requests for new topics or a daily goal | Refuse until the chapter is approved (D6). Add to a "later" list. |
| Accessibility is postponed | Axe violations pile up | Make the axe check a merge blocker from Phase 2. |
| Citations are wrong | A link or quote does not match the source | Read the source before writing it. Remove the anchor if you cannot verify it. |
| Progress is lost | Users clear browser data | Export and import (section 12.3). Remind once in Settings. |
| Browser performance | Enumeration exceeds 100 ms | Lower the action limit for that scene, or split the scene. |

---

## 17. Open items for you to answer

1. **O1.** Confirm the eight scenes in section 8.5, or name the ones to change.
2. **O2.** Describe one real concurrency bug you hit or saw. Give the symptom, the code shape, and how it was fixed. Scene 8 will use it.
3. **O3.** Hosting: Cloudflare Pages, Netlify, or GitHub Pages.
4. **O4.** Archive the SwiftUI app immediately (recommended), or keep it runnable for comparison for a few weeks.
5. **Name.** Keep "Probe" (D8).

When you answer, the next deliverable is the Phase 0 checklist with your actual paths filled in.

---

## Appendix A: Prompts for an AI coding agent

Use these in Cursor or Claude Code, one at a time. Each prompt assumes `AGENTS.md` is in the repository root.

**A1. Phase 0 helper (archive audit, no deletions).**
> Read the old repository at ~/Desktop/ProgrammingApp. List every file that belongs to the SwiftUI app, the Spring Boot backend, the Flyway migrations, the Docker files, and the scripts. Group them into the categories in section 10.7 of probe-web-redesign.md. Do not delete anything. Output a table with the path, the category, and the recommended action.

**A2. Phase 1: DSL and types.**
> Implement src/model/types.ts and src/model/dsl.ts as described in section 7.2 and 7.3 of probe-web-redesign.md. Add unit tests for each DSL operation. Keep every file under 300 lines. Do not add any UI code.

**A3. Phase 1: happens-before and enumeration.**
> Implement src/model/happensBefore.ts and src/model/enumerate.ts following section 7.4 and 7.5. The linear extension generator must be a backtracking generator. Enforce the candidate limit. Write enumerate.test.ts with the cases from section 13.2. Do not hard-code any outcome.

**A4. Phase 1: litmus tests.**
> Write src/model/__tests__/litmus.test.ts with the tests L1 to L14 from section 7.7 of probe-web-redesign.md. Each test asserts both mustContain and mustExclude. Do not modify the expectations to match the output without writing the reason in a comment and in the PR description. Report any test that fails and explain the JLS section that governs it.

**A5. Phase 2: shell.**
> Build the Map, SceneRunner, and Settings screens per sections 3, 12.1, and 12.5 of probe-web-redesign.md. Use the color and type tokens in section 3.3 and 3.4. Use no component library. Every interactive element must be operable by keyboard and must have a visible focus state. Add a Playwright test for the keyboard path through the map.

**A6. Phase 3: scene 1 stage.**
> Build the Stage for scene 1 using the snapshot from src/model/trace.ts. ThreadLanes and MemoryColumn only render values present in the snapshot. Add the Stale emphasis, playback controls, and the text description for screen readers (section 12.6). Do not add decorative motion. Respect reduced motion.

**A7. Phase 4: any scene.**
> Create scene NN following section 8.4 of probe-web-redesign.md. Write scene.ts, copy.md, and story.ts. Run npm run validate and fix any failures by changing the scene content, not the model. Do not add a citation you have not read; mark any missing source as TODO and tell me.

---

## Appendix B: Glossary for the reader

- **Happens-before:** a partial order on actions. If A happens-before B, then B is guaranteed to see A's effects.
- **Program order:** the order of actions within one thread, as written.
- **Synchronization order:** a single total order over monitor and volatile actions, consistent with program order.
- **Synchronizes-with:** an edge from an unlock to a later lock on the same monitor, a volatile write to a later volatile read, a thread start to the child's first action, and a child's last action to a join.
- **Plain read:** a read of a non-volatile field, not inside a synchronized block.
- **Stale value:** a value that a read is allowed to return by the model but that the reader's intuition did not expect.
- **Litmus test:** a tiny program with a small set of allowed and forbidden outcomes, used to check that a model or a machine behaves as its specification says.
- **Candidate execution:** one combination of a synchronization order and read-from choices, checked for consistency.
