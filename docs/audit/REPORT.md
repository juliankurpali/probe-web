# Probe Web compliance audit

Date: 13 Dec 2026 (Europe/Tirane). Repo `~/Desktop/probe-web` HEAD `61155b3`. Live `https://probe-web-tkqy.onrender.com/` (same Vite hashes as local `dist`). Documents: `AGENTS.md`, `docs/probe-web-redesign.md` v1.0.

Screenshots: `docs/audit/screenshots/` (45 files: map, settings, scene 1 five beats × 360/768/1280 × light/dark, plus reduced-motion and 360 tabs).

No stop condition: litmus L1–L14 pass; no backend/`fetch`; Apply does not execute Java; Verify is prediction + break-it, not a random MCQ bank.

---

## Commands (local)

```
npm ci          exit 0
npm run typecheck   exit 0
npm run lint        exit 0
npm test            exit 0  (37 tests, 14 litmus)
npm run build       exit 0  (validate-content: ok; check-no-network: ok)
npm run test:e2e    exit 0  (32 passed, 4 skipped)
```

GitHub Actions `ci.yml` on `main` **fails**: Playwright writes to absolute Cursor AgentStores paths (`e2e/shell.spec.ts`, `e2e/scene-01.spec.ts`). Local e2e passes because those directories exist.

Deploy vs main: live `index-BsJovTOO.js` + `index-D9SR9aIj.css` match local `dist/` after `npm run build`. Same tree as `61155b3`.

---

## Decisions D1–D9

| ID | Status | Evidence |
|---|---|---|
| D1 Static web, Swift archived | **DONE** | Vite SPA `index.html`; no `.swift` in repo. Archive copies in `content-source/archive/`. |
| D2 Apply does not run Java | **DONE** | `src/apply/check.ts` enumerates DSL programs. Preview is a string. No JVM. |
| D3 Animations of model runs | **PARTIAL** | `src/viz/Stage.tsx` + `trace.ts` snapshots. Playback exists. Blocks show action **kind** (`read`/`write`), not observed values. Little motion of blocks. |
| D4 No backend; progress in browser | **DONE** | `src/progress/persist.ts` key `probe:v1`. `check-no-network.ts` on build. |
| D5 No random MCQ; Verify is predict + break-it | **DONE** | `src/beats/Verify.tsx` multi-select of scene candidates + “Cause the bug”. Matches §9.1/§9.5 candidate lists, not a quiz bank. |
| D6 One chapter (JMM) | **DONE** | `src/scenes/index.ts` eight JMM titles only. |
| D7 Single user, any device | **DONE** | No accounts. Map + 360px tabs. |
| D8 Name Probe | **DONE** | `index.html` title; header brand. |
| D9 Real-world anchors with sources | **PARTIAL** | Scene 1 Oracle tutorial (`story.ts` `read: true`). Scene 2 Shipilev JMM Pragmatics (`read: true`). Scenes 3–8 have no `story.ts`. |

D10/O2 scene 8 incident: **MISSING** (open). O3 hosting default was Cloudflare Pages; live is **Render** (`render.yaml`) — **DEVIATED**.

---

## §3 Design direction

### 3.1 Avoid list (vs screenshots)

| Avoid | Status | Note |
|---|---|---|
| Cream + terracotta | **DONE** | Cool grey paper `#f2f4f5`. |
| Near-black + acid green | **DONE** | Dark `#101418`, no neon. |
| SaaS card grid / shadows | **DONE** | List map, no card shadows. |
| Tracked-out all-caps eyebrows | **DONE** | Sentence case. |
| Middle-dot meta | **DONE** | Not used. |
| Gradient washes | **DONE** | Flat. |
| Arrows on every link | **DONE** | Underline titles only. |
| Fade-and-slide-up everywhere | **DONE** | No section entrance animation. |
| Numbered 01 markers except map | **PARTIAL** | Map uses `1`…`8` (allowed). Beat bar is not numbered. |

Honest critique: the page is a **plain form**, not a lab bench. Stage is three empty-looking boxes with `read`/`write` kinds. Stale moment is not visible at step 0 (default). Duplicate narration (live region + beat body). Chrome is three equal outline buttons, not “Map | Scene 1 | beats” from §3.5. Phone: stage is below copy on Visualize 360 (`visualize-360-tabs.png`) because tabs+stage share the right column after beat content.

### 3.3 Tokens

| Token | Spec light | Code (`theme.css`) | Status |
|---|---|---|---|
| paper | #F2F4F5 | #f2f4f5 | **DONE** |
| ink | #15191D | #15191d | **DONE** |
| graphite | **#6B7680** | **#4e5963** | **DEVIATED** (darker for WCAG AA on paper; Phase 2) |
| thread-a/b, stale | match | match | **DONE** |
| Stale: label + dashed + icon | label + dashed | **no icon** | **PARTIAL** (`Stage.tsx` “stale read”, outline; no icon) |

### 3.4 Fonts

Self-hosted woff2 in `public/fonts/` + `fonts.css`. Three families only. **DONE**. Body 18px. Scale tokens exist.

### 3.5 Layout

Desktop two-column in `SceneRunner.module.css`. **PARTIAL**: header does not contain scene title + beat row; beat bar is under h1. Playback is only on the stage, not combined with Back/Next on phone as drawn.

### 3.6 Motion

`--ease-move` and 200ms token. Stale outline 600ms. Reduced motion: animation none on stale; e2e confirms no autoplay. **PARTIAL**: no 350ms block travel; `motion` package unused.

### 3.7 Voice

Sentence case, verb buttons. **PARTIAL**: “Finish beat” is process language; live copy duplicates beat copy.

---

## §4 Principles (AGENTS.md)

| # | Status | Evidence |
|---|---|---|
| 1 Model is source of truth | **PARTIAL** | Checker uses enumerator. UI still hard-codes fail outcomes (`Understand.tsx` `count=1`, `Visualize.tsx` `all.add("count=1")`). |
| 2 Litmus must pass | **DONE** | L1–L14 in `litmus.test.ts`; 14/14 pass. |
| 3 Motion shows state | **PARTIAL** | Stage from snapshots; kinds not values. |
| 4 Covers / doesn’t notes | **MISSING in UI** | Fields in `scene.ts`; **not rendered** in beats. |
| 5 No backend calls | **DONE** | `scripts/check-no-network.ts`. |
| 6 No new topics | **DONE** | |
| 7 A11y is done | **PARTIAL** | Keyboard + axe e2e locally 0. CI e2e red. Stale without icon. |
| 8 Files &lt; 300 lines | **DONE** | `wc` on `src/`: none over 300 (`rf.ts` 264). |

---

## §6 Repository layout

**PARTIAL.** Present: AGENTS, Vite, CI, fonts, model, beats, shell, progress, scenes 01–02, validate scripts.

Missing vs 6.3: `src/viz/ThreadLanes.tsx`, `MemoryColumn.tsx`, `HbArrows.tsx`, `CacheLanes.tsx`, `Counterexample.tsx`, `Playback.tsx`, `Stale.tsx` (folded into `Stage.tsx`); `apply/ProgramEditor.tsx`, `JavaPreview.tsx`, `Checker.tsx` (folded into `check.ts` + `Apply.tsx`); `content/validate.ts` (lives in `scripts/`); `lib/ids.ts`; `e2e/map.spec.ts` (covered by `shell.spec.ts`); scene folders 03–08.

Extra: `render.yaml` (O3 Render), `src/model/witness.ts`, `linearExtensions.ts`.

---

## §7 Litmus L1–L14

**DONE** (tests exist and pass). Each asserts mustContain and mustExclude via `assertLitmus`. L3 mustContain includes `r1=1,r2=1` (spec text only listed exclude). L11 named OOTA exclusion.

---

## §8 Eight scenes + citations

| Scene | Status |
|---|---|
| 1 Lost update | **DONE** content (`scene.ts`, `copy.md`, `story.ts` Oracle, `read: true`) |
| 2 Visibility | **DONE** content (Shipilev, JIT panel labeled not model output) |
| 3–8 | **MISSING** (map labels only; Experiment preview empty) |

Citation TODOs: **none** for 1–2. 3–8 unauthored.

---

## §9 Beats

**PARTIAL.** All five components exist. Understand: prediction then stage. Visualize: rule checkboxes mapped to programs (toggling `po` only hides arrows; other rules switch programs — honest-ish). Experiment: Find prompts + Step t1/t2 along a **fixed witness**, not a free enabled-action scheduler (§9.3). Apply: global field/sync toggles, not per-row editor; checker kinds passed/overlocked/failed. Verify: multi-select + break-it + self-assessment.

---

## §10 Swift / Spring

**DONE** in this repo: no SwiftUI/Spring sources. Reference markdown/JSON only under `content-source/archive/`.

---

## §12 Keyboard / a11y / progress

**PARTIAL.** `keyboard.ts` implements the §12.5 table. `aria-live` on beat change (`SceneRunner.tsx`). Stage `role="img"` + details. Progress Zod + export/import. Graphite darkened for contrast. Missing: stale icon; model-covers live text; CI axe on GitHub.

---

## §13 CI

**PARTIAL.** `.github/workflows/ci.yml` runs typecheck, lint, test, build, e2e. Latest `main` run **failed** on screenshot `ENOENT` to AgentStores paths. Local e2e green.

---

## Visual problems (ranked)

1. Stage shows action kinds, not snapshot values — the lab diagram does not teach.
2. Stale emphasis is easy to miss (step 0 default; no icon; outline-only).
3. Duplicate narration (aria-live paragraph + beat body) doubles the left column.
4. Chrome is generic outline buttons; §3.5 wants Map + scene title + beats in one bar.
5. Apply dumps raw action ids (`main: start`) instead of a row editor + Java preview as the focus.
6. Phone Visualize: stage not first; tabs and lanes both show; cramped.
7. Empty stage boxes feel like unfilled wireframes, not graph paper.
8. `motion` unused; no write-landing / lock-taken motion.
9. Graphite token ≠ spec (intentional AA) but secondary copy is still weak hierarchy.
10. Locked map rows look like the same weight as the current scene; current inset is subtle.
11. Beat “Finish beat” is extra chrome vs Play/Step.
12. Code preview is unhighlighted `<pre>` (`shiki` unused).
13. Bundle JS 370 kB / 112 kB gzip (shell+scenes together; §15 Phase 5 wanted lazy scenes).
14. Dark theme is fine; buttons stay paper-on-ink outline and look loud.

Product-changing deviations: scenes 3–8 unbuilt; Apply not a structured editor; Experiment not a true enabled-action scheduler; modelCovers not shown; CI cannot merge; hosting is Render not Cloudflare.

---

## Stop check

Do **not** stop. Litmus green. No Java execution. No backend. No random MCQ.

Part 3 may proceed on `redesign/visual-v2` without editing `src/model` or litmus.

---

## Part 3 (`redesign/visual-v2`)

No model or litmus edits. Five steps in `CHANGELOG.md`. After-step screenshots: `docs/audit/screenshots/after-step5-*.png`. Remaining: scenes 3–8, true scheduler, Apply row editor, unused `motion`/`shiki`, lazy scenes, O2 incident, CI on GitHub until this branch is default.
