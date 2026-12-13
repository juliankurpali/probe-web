import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { checkProgram, programIdForEdits, runChecker, type ApplyEdits } from "../src/apply/check.ts";
import { copySections, paragraphSentenceCount } from "../src/content/markdown.ts";
import { SceneSchema } from "../src/content/schema.ts";
import { enumerateOutcomes, outcomeList } from "../src/model/enumerate.ts";
import { lostUpdateMeta } from "../src/scenes/01-lost-update/scene.ts";
import { lostUpdatePrograms } from "../src/scenes/01-lost-update/programs.ts";
import { lostUpdateStory } from "../src/scenes/01-lost-update/story.ts";
import { visibilityMeta } from "../src/scenes/02-visibility/scene.ts";
import { visibilityPrograms } from "../src/scenes/02-visibility/programs.ts";
import { visibilityStory } from "../src/scenes/02-visibility/story.ts";
import { joinReadMeta } from "../src/scenes/09-join-read/scene.ts";
import { joinReadPrograms } from "../src/scenes/09-join-read/programs.ts";
import { joinReadStory } from "../src/scenes/09-join-read/story.ts";
import type { Program } from "../src/model/types.ts";

const errors: string[] = [];
const todos: string[] = [];

function fail(msg: string): void {
  errors.push(msg);
}

function walkFiles(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkFiles(path, out);
    else if (/\.(ts|tsx|css|md)$/.test(name)) out.push(path);
  }
}

function lineCount(path: string): number {
  return readFileSync(path, "utf8").split("\n").length;
}

const files: string[] = [];
walkFiles("src", files);
walkFiles("scripts", files);
walkFiles("e2e", files);
for (const path of files) {
  const n = lineCount(path);
  if (n > 300) fail(`${path} has ${n} lines (max 300)`);
}

type Bundle = {
  meta: unknown;
  programs: Record<string, Program>;
  copyPath: string;
  story: { sources: { label: string; url: string; read: boolean }[] };
};

const bundles: Bundle[] = [
  {
    meta: lostUpdateMeta,
    programs: lostUpdatePrograms,
    copyPath: "src/scenes/01-lost-update/copy.md",
    story: lostUpdateStory,
  },
  {
    meta: visibilityMeta,
    programs: visibilityPrograms,
    copyPath: "src/scenes/02-visibility/copy.md",
    story: visibilityStory,
  },
  {
    meta: joinReadMeta,
    programs: joinReadPrograms,
    copyPath: "src/scenes/09-join-read/copy.md",
    story: joinReadStory,
  },
];

for (const bundle of bundles) {
  const parsed = SceneSchema.safeParse(bundle.meta);
  if (!parsed.success) {
    fail(`schema: ${parsed.error.message}`);
    continue;
  }
  const meta = parsed.data;
  if (!meta.modelCovers.trim() || !meta.modelDoesNot.trim()) {
    fail(`${meta.id}: empty modelCovers or modelDoesNot`);
  }
  for (const exp of meta.expected) {
    const program = bundle.programs[exp.program];
    if (!program) {
      fail(`${meta.id}: missing program ${exp.program}`);
      continue;
    }
    const got = new Set(outcomeList(enumerateOutcomes(program)));
    for (const o of exp.mustContain) {
      if (!got.has(o)) fail(`${meta.id} ${exp.program}: missing ${o}`);
    }
    for (const o of exp.mustExclude) {
      if (got.has(o)) fail(`${meta.id} ${exp.program}: produced excluded ${o}`);
    }
  }
  const broken = bundle.programs[meta.brokenProgram];
  if (broken) {
    const got = new Set(outcomeList(enumerateOutcomes(broken)));
    if (!got.has(meta.failOutcome)) {
      fail(`${meta.id}: broken program missing failOutcome ${meta.failOutcome}`);
    }
  }
  for (const pred of meta.predictions) {
    const tempting = pred.candidates.some((c) => !c.correct);
    if (!tempting) fail(`${meta.id} ${pred.id}: needs a tempting wrong candidate`);
    if (pred.beat !== "verify") continue;
    const programId = meta.id === "01-lost-update" ? "three" : meta.brokenProgram;
    const program = bundle.programs[programId];
    if (!program) continue;
    const got = new Set(outcomeList(enumerateOutcomes(program)));
    for (const c of pred.candidates) {
      if (!c.outcome.includes("=")) continue;
      if (c.correct && !got.has(c.outcome)) {
        fail(`${meta.id} ${pred.id}: correct ${c.outcome} is not a model outcome`);
      }
      if (!c.correct && got.has(c.outcome)) {
        fail(`${meta.id} ${pred.id}: marked wrong but model produces ${c.outcome}`);
      }
    }
  }
  const sceneDef = {
    meta,
    programs: bundle.programs,
    copy: "",
    story: { title: "", summary: "", takeaway: "", sources: bundle.story.sources },
  };
  for (const fix of meta.apply.minimalFixes) {
    const edits = editsFor(meta.id, fix.programs);
    const result = runChecker(sceneDef, edits);
    if (result.kind === "failed") {
      fail(`${meta.id}: minimal fix ${fix.id} failed checker (${result.counterexample})`);
    }
    const program = bundle.programs[programIdForEdits(sceneDef, edits)];
    if (program) {
      const chk = checkProgram(program, meta.apply.accept);
      if (!chk.ok) fail(`${meta.id}: minimal fix ${fix.id} does not meet accept`);
    }
  }
  const copy = readFileSync(bundle.copyPath, "utf8");
  const sections = copySections(copy);
  for (const [name, text] of Object.entries(sections)) {
    if (paragraphSentenceCount(text) > 4) fail(`${meta.id} ${name}: paragraph longer than 4 sentences`);
  }
  for (const src of bundle.story.sources) {
    if (!src.read) todos.push(`${meta.id}: TODO unread source ${src.label} ${src.url}`);
  }
}

function editsFor(sceneId: string, programId: string): ApplyEdits {
  if (programId === "atomic") return { field: "atomic", synchronized: false };
  if (programId === "synced") return { field: "plain", synchronized: true };
  if (programId === "volatile") return { field: "volatile", synchronized: false };
  if (sceneId === "09-join-read" && programId === "fixed") {
    return { field: "plain", synchronized: true };
  }
  void sceneId;
  return { field: "plain", synchronized: false };
}

if (todos.length) {
  for (const t of todos) console.warn(t);
}
if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log("validate-content: ok");
