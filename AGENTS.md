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
