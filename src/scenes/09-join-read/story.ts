import type { SceneStory } from "../../content/catalog.ts";

export const joinReadStory: SceneStory = {
  title: "Join before read",
  summary:
    "A child thread writes a field. Main must not read it until join, or the model still allows the initial value.",
  takeaway: "Join on a thread happens-before your next action on the joining thread.",
  sources: [
    {
      label: "JLS 17.4.4 — Thread start and join",
      url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.4",
      read: true,
    },
  ],
};