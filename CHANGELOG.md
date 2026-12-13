# Changelog

## visual-v2

### Step 1 — Tokens and chrome
- Documented graphite `#4e5963` as the AA stand-in for spec `#6B7680`.
- Header actions are text links, not three equal outline tiles.
- Stage uses graph-paper rules. Stale cells get a mark plus “stale read”.

### Step 2 — Layout
- Mobile `order` applies to the whole stage column so the bench sits first.
- Map current scene uses a stronger ink rule and a light wash.
- Live region announces the beat name only (no duplicated narration).

### Step 3 — Stage as the lab bench
- Lane blocks show snapshot values (`read count = 0`), not only action kinds.

### Step 4 — Beats and Apply
- Understand shows “What this model covers / does not”.
- Apply no longer lists raw action ids; Java preview stays.
- Outcome targets for Understand/Experiment/Apply come from scene metadata.

### Step 5 — CI and audit
- Playwright screenshots write under `test-results/` so GitHub Actions can run.
- Audit report and screenshots live in `docs/audit/`.
