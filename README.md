# Probe Web

A static web app that teaches the Java Memory Model through eight scenes. No backend. No accounts. Offline after first load.

Pilot scenes 1 (Lost update) and 2 (Visibility) are in this tree. Scenes 3–8 are not started.

## Deploy

Static Vite `dist`. No environment variables.

On Render: New Blueprint, pick this GitHub repo. `render.yaml` runs `npm ci && npm run build`, publishes `dist`, and rewrites unknown paths to `index.html`.

## Archive

The SwiftUI iOS app and Spring backend were removed from `~/Desktop/ProgrammingApp` on branch `redesign/web-start`. Restore from:

- Git tag `archive/swiftui-and-spring-final`
- Mirror clone `~/Desktop/ProgrammingApp.mirror.git`
- Zip `~/Desktop/ProgrammingApp-backup-2026-12-13.zip`

Narrative and JSON copies used for the JMM chapter live in `content-source/archive/`. They are reference only.

## Node

Pin the Node LTS major in `.nvmrc`. Use `nvm use`, then `npm install` (first time) or `npm ci`.

## Scripts

See `AGENTS.md`. `npm run build` validates content, typechecks, builds with Vite, and runs the no-network check.

## Fonts

Self-hosted woff2 files belong in `public/fonts/` (no Google Fonts). None were available this turn, so `fonts.css` is a placeholder until licensed files are added.

## Docs

`docs/probe-web-redesign.md` is the full redesign plan.
