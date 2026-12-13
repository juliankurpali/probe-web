import type { Program } from "../model/types.ts";
import { lostUpdateMeta } from "../scenes/01-lost-update/scene.ts";
import { lostUpdatePrograms } from "../scenes/01-lost-update/programs.ts";
import { lostUpdateStory } from "../scenes/01-lost-update/story.ts";
import lostUpdateCopy from "../scenes/01-lost-update/copy.md?raw";
import { visibilityMeta } from "../scenes/02-visibility/scene.ts";
import { visibilityPrograms } from "../scenes/02-visibility/programs.ts";
import { visibilityStory } from "../scenes/02-visibility/story.ts";
import visibilityCopy from "../scenes/02-visibility/copy.md?raw";
import { joinReadMeta } from "../scenes/09-join-read/scene.ts";
import { joinReadPrograms } from "../scenes/09-join-read/programs.ts";
import { joinReadStory } from "../scenes/09-join-read/story.ts";
import joinReadCopy from "../scenes/09-join-read/copy.md?raw";
import type { SceneMeta } from "./schema.ts";

export interface SceneSource {
  label: string;
  url: string;
  read: boolean;
}

export interface SceneStory {
  title: string;
  summary: string;
  takeaway: string;
  sources: SceneSource[];
}

export interface SceneDef {
  meta: SceneMeta;
  programs: Record<string, Program>;
  copy: string;
  story: SceneStory;
}

export const PILOT_SCENES: SceneDef[] = [
  {
    meta: lostUpdateMeta,
    programs: lostUpdatePrograms,
    copy: lostUpdateCopy,
    story: lostUpdateStory,
  },
  {
    meta: visibilityMeta,
    programs: visibilityPrograms,
    copy: visibilityCopy,
    story: visibilityStory,
  },
  {
    meta: joinReadMeta,
    programs: joinReadPrograms,
    copy: joinReadCopy,
    story: joinReadStory,
  },
];

export function sceneDef(id: string): SceneDef | undefined {
  return PILOT_SCENES.find((s) => s.meta.id === id);
}
